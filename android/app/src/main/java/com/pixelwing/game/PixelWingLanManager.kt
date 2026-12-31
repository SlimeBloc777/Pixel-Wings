package com.pixelwing.game

import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.BufferedWriter
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.security.SecureRandom
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Gestor LAN Wi-Fi nativo para Pixel Wing mediante sockets TCP/JSON (puerto 45454).
 * Funciona 100% offline en la misma red Wi-Fi sin debilitar usesCleartextTraffic del WebView.
 */
class PixelWingLanManager(
    private val webView: WebView,
) {
    companion object {
        const val LAN_PORT = 45454
        private const val MAX_PLAYERS = 8
        private const val STEAL_COOLDOWN_MS = 2500L
        private const val CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        private val PALETTE = arrayOf(
            "#fbbf24",
            "#38bdf8",
            "#fb7185",
            "#34d399",
            "#c084fc",
            "#fb923c",
            "#f472b6",
            "#60a5fa",
        )
        private val VALID_POWERS = setOf("shield", "snowball", "magnet", "slowmo", "laser", "turbo")
        private val VALID_GAME_MODES = setOf("classic", "battle", "race", "arena")
        private val rng = SecureRandom()
    }

    private data class PlayerEntry(
        val id: String,
        var alias: String,
        var skinId: String,
        val color: String,
        val isHost: Boolean,
        var y: Double = 240.0,
        var vy: Double = 0.0,
        var angle: Double = 0.0,
        var score: Int = 0,
        var alive: Boolean = true,
        var lives: Int = 3,
        var team: String? = null,
        var raceProgress: Double = 0.0,
        var raceLap: Int = 1,
        var raceFinished: Boolean = false,
        var raceFinishMs: Long = 0L,
        var activePowerUp: String? = null,
        @Volatile var lastUpdateMs: Long = System.currentTimeMillis(),
    ) {
        fun toJson(): JSONObject = JSONObject().apply {
            put("id", id)
            put("alias", alias)
            put("skinId", skinId)
            put("color", color)
            put("isHost", isHost)
            put("y", y)
            put("vy", vy)
            put("angle", angle)
            put("score", score)
            put("alive", alive)
            put("lives", lives)
            if (team != null) put("team", team)
            put("raceProgress", raceProgress)
            put("raceLap", raceLap)
            put("raceFinished", raceFinished)
            put("raceFinishMs", raceFinishMs)
            if (activePowerUp != null) put("activePowerUp", activePowerUp) else put("activePowerUp", JSONObject.NULL)
        }
    }

    private data class ClientConn(
        val playerId: String,
        val socket: Socket,
        val writer: BufferedWriter,
    ) {
        private val writeLock = Any()

        fun send(jsonLine: String): Boolean = synchronized(writeLock) {
            return try {
                writer.write(jsonLine)
                writer.newLine()
                writer.flush()
                true
            } catch (_: Exception) {
                false
            }
        }

        fun closeQuietly() {
            try {
                socket.close()
            } catch (_: Exception) {
            }
        }
    }

    private val executor = Executors.newCachedThreadPool()
    private val destroyed = AtomicBoolean(false)

    @Volatile
    private var isHostMode = false

    @Volatile
    private var serverSocket: ServerSocket? = null

    @Volatile
    private var clientSocket: Socket? = null

    @Volatile
    private var clientWriter: BufferedWriter? = null
    private val clientWriteLock = Any()

    @Volatile
    private var selfId: String = ""

    @Volatile
    private var roomCode: String = ""

    @Volatile
    private var hostIp: String = ""

    @Volatile
    private var roomStatus: String = "lobby"

    @Volatile
    private var matchSeed: Int = 1

    @Volatile
    private var roomGameMode: String = "classic"

    @Volatile
    private var roomRaceLevelIndex: Int = -1

    @Volatile
    private var roomRaceRandom: Boolean = true

    private val players = ConcurrentHashMap<String, PlayerEntry>()
    private val clients = ConcurrentHashMap<String, ClientConn>()
    private val stealCooldowns = ConcurrentHashMap<String, Long>()
    private val lastRelayMs = ConcurrentHashMap<String, Long>()
    private val roomLock = Any()

    fun createRoom(
        aliasRaw: String?,
        skinIdRaw: String?,
        gameModeRaw: String? = "classic",
        raceLevelIndexRaw: Int = -1,
        raceRandomRaw: Boolean = true,
    ) {
        if (destroyed.get()) return
        val safeMode = if (gameModeRaw != null && gameModeRaw in VALID_GAME_MODES) gameModeRaw else "classic"
        executor.execute {
            leaveRoomInternal(emitLeft = false)
            val alias = sanitizeAlias(aliasRaw)
            val skinId = sanitizeSkinId(skinIdRaw)
            val ip = findLocalIpv4()
            val code = generateRoomCode()
            val pid = "host_${randomHex(6)}"

            val server = try {
                ServerSocket().apply {
                    reuseAddress = true
                    bind(InetSocketAddress(LAN_PORT))
                }
            } catch (_: Exception) {
                emitError("CONNECT_ERROR")
                return@execute
            }

            synchronized(roomLock) {
                isHostMode = true
                serverSocket = server
                selfId = pid
                roomCode = code
                hostIp = ip
                roomStatus = "lobby"
                roomGameMode = safeMode
                roomRaceLevelIndex = raceLevelIndexRaw.coerceIn(-1, 49)
                roomRaceRandom = raceRandomRaw
                matchSeed = rng.nextInt(1_000_000).coerceAtLeast(1)
                players.clear()
                clients.clear()
                stealCooldowns.clear()
                lastRelayMs.clear()
                players[pid] = PlayerEntry(
                    id = pid,
                    alias = alias,
                    skinId = skinId,
                    color = PALETTE[0],
                    isHost = true,
                    team = if (safeMode == "arena") "blue" else null,
                )
            }

            emitEvent(
                JSONObject().apply {
                    put("type", "room_joined")
                    put("playerId", pid)
                    put("room", buildRoomJsonLocked())
                },
            )

            acceptLoop(server, code)
        }
    }

    fun joinRoom(ipRaw: String?, codeRaw: String?, aliasRaw: String?, skinIdRaw: String?) {
        if (destroyed.get()) return
        val ip = normalizeHostIp(ipRaw)
        val code = codeRaw?.trim()?.uppercase()?.replace(Regex("[^A-Z0-9]"), "")?.take(6).orEmpty()
        val alias = sanitizeAlias(aliasRaw)
        val skinId = sanitizeSkinId(skinIdRaw)

        if (ip.isEmpty() || code.isEmpty()) {
            emitError("ROOM_NOT_FOUND")
            return
        }

        executor.execute {
            leaveRoomInternal(emitLeft = false)
            val socket = Socket()
            try {
                socket.tcpNoDelay = true
                socket.keepAlive = true
                socket.connect(InetSocketAddress(ip, LAN_PORT), 4500)
            } catch (_: Exception) {
                try {
                    socket.close()
                } catch (_: Exception) {
                }
                emitError("CONNECT_ERROR")
                return@execute
            }

            val writer = BufferedWriter(OutputStreamWriter(socket.getOutputStream(), Charsets.UTF_8))
            val reader = BufferedReader(InputStreamReader(socket.getInputStream(), Charsets.UTF_8))
            var hasJoined = false

            synchronized(roomLock) {
                isHostMode = false
                clientSocket = socket
                clientWriter = writer
                hostIp = ip
                roomCode = code
            }

            val joinMsg = JSONObject().apply {
                put("type", "join_room")
                put("code", code)
                put("alias", alias)
                put("skinId", skinId)
            }.toString()
            sendToHost(joinMsg)

            try {
                while (!socket.isClosed && !destroyed.get()) {
                    val line = reader.readLine() ?: break
                    if (line.isBlank()) continue
                    val obj = try {
                        JSONObject(line)
                    } catch (_: Exception) {
                        continue
                    }
                    val type = obj.optString("type")
                    if (type == "room_joined") {
                        hasJoined = true
                        val assigned = obj.optString("playerId")
                        if (assigned.isNotEmpty()) selfId = assigned
                    }
                    emitEvent(obj)
                    if (type == "room_left") break
                    if (type == "error" && !hasJoined) break
                }
            } catch (_: Exception) {
                // Socket cerrado
            } finally {
                if (!isHostMode && clientSocket === socket) {
                    leaveRoomInternal(emitLeft = hasJoined)
                }
            }
        }
    }

    fun leaveRoom() {
        executor.execute {
            leaveRoomInternal(emitLeft = true)
        }
    }

    fun startMatch() {
        executor.execute {
            if (!isHostMode) return@execute
            val seed: Int
            val roomJson: JSONObject
            synchronized(roomLock) {
                if (players.isEmpty()) return@execute
                roomStatus = "playing"
                seed = (rng.nextInt(999_999) + 1)
                matchSeed = seed
                stealCooldowns.clear()
                val ordered = players.values.sortedByDescending { it.isHost }
                val half = kotlin.math.ceil(ordered.size / 2.0).toInt().coerceAtLeast(1)
                ordered.forEachIndexed { idx, p ->
                    p.score = 0
                    p.alive = true
                    p.lives = 3
                    if (roomGameMode == "arena") {
                        p.team = if (idx < half) "blue" else "red"
                    }
                    p.raceProgress = 0.0
                    p.raceLap = 1
                    p.raceFinished = false
                    p.raceFinishMs = 0L
                    p.y = 240.0
                    p.vy = 0.0
                    p.angle = 0.0
                    p.activePowerUp = null
                }
                roomJson = buildRoomJsonLocked()
            }
            val msg = JSONObject().apply {
                put("type", "match_started")
                put("seed", seed)
                put("room", roomJson)
            }
            emitEvent(msg)
            broadcastToClients(msg.toString())
        }
    }

    fun sendState(rawJson: String?) {
        val text = rawJson?.trim().orEmpty()
        if (text.isEmpty()) return
        executor.execute {
            val state = try {
                JSONObject(text)
            } catch (_: Exception) {
                return@execute
            }
            if (isHostMode) {
                val p = players[selfId] ?: return@execute
                applyIncomingState(p, state)
                val msg = JSONObject().apply {
                    put("type", "player_state")
                    put("player", p.toJson())
                }.toString()
                broadcastToClients(msg)
            } else {
                state.put("type", "player_state")
                sendToHost(state.toString())
            }
        }
    }

    fun requestSteal(targetIdRaw: String?, powerTypeRaw: String?) {
        val targetId = targetIdRaw?.trim().orEmpty()
        if (targetId.isEmpty()) return
        executor.execute {
            if (isHostMode) {
                handleStealOnHost(selfId, targetId)
            } else {
                val msg = JSONObject().apply {
                    put("type", "steal_request")
                    put("targetId", targetId)
                    if (!powerTypeRaw.isNullOrBlank()) put("powerType", powerTypeRaw)
                }.toString()
                sendToHost(msg)
            }
        }
    }

    fun sendLaserAttack(targetIdRaw: String?) {
        val targetId = targetIdRaw?.trim().orEmpty()
        if (targetId.isEmpty()) return
        executor.execute {
            if (isHostMode) {
                handleLaserAttackOnHost(selfId, targetId)
            } else {
                val msg = JSONObject().apply {
                    put("type", "laser_attack")
                    put("targetId", targetId)
                }.toString()
                sendToHost(msg)
            }
        }
    }

    fun shutdown() {
        destroyed.set(true)
        leaveRoomInternal(emitLeft = false)
        executor.shutdownNow()
    }

    private fun acceptLoop(server: ServerSocket, expectedCode: String) {
        try {
            while (!server.isClosed && !destroyed.get()) {
                val sock = try {
                    server.accept()
                } catch (_: Exception) {
                    break
                }
                sock.tcpNoDelay = true
                sock.keepAlive = true
                executor.execute { handleClientSocket(sock, expectedCode) }
            }
        } finally {
            try {
                server.close()
            } catch (_: Exception) {
            }
        }
    }

    private fun handleClientSocket(socket: Socket, expectedCode: String) {
        var assignedId: String? = null
        try {
            val reader = BufferedReader(InputStreamReader(socket.getInputStream(), Charsets.UTF_8))
            val writer = BufferedWriter(OutputStreamWriter(socket.getOutputStream(), Charsets.UTF_8))
            val sendLine: (String) -> Boolean = { line ->
                try {
                    writer.write(line)
                    writer.newLine()
                    writer.flush()
                    true
                } catch (_: Exception) {
                    false
                }
            }

            // Esperar mensaje inicial join_room
            val firstLine = reader.readLine() ?: return
            val firstMsg = try {
                JSONObject(firstLine)
            } catch (_: Exception) {
                return
            }
            if (firstMsg.optString("type") != "join_room") return

            val code = firstMsg.optString("code").trim().uppercase().replace(Regex("[^A-Z0-9]"), "").take(6)
            if (code != expectedCode) {
                sendLine(JSONObject().put("type", "error").put("code", "ROOM_NOT_FOUND").toString())
                return
            }

            val conn: ClientConn
            val entry: PlayerEntry
            val roomJson: JSONObject
            synchronized(roomLock) {
                val maxCap = if (roomGameMode == "arena") 4 else MAX_PLAYERS
                if (players.size >= maxCap) {
                    sendLine(JSONObject().put("type", "error").put("code", "ROOM_FULL").toString())
                    return
                }
                val pid = "lan_${randomHex(6)}"
                assignedId = pid
                val color = pickColorLocked()
                val assignedTeam = if (roomGameMode == "arena") {
                    if (players.size % 2 == 1) "red" else "blue"
                } else null
                entry = PlayerEntry(
                    id = pid,
                    alias = sanitizeAlias(firstMsg.optString("alias")),
                    skinId = sanitizeSkinId(firstMsg.optString("skinId")),
                    color = color,
                    isHost = false,
                    alive = roomStatus == "lobby",
                    team = assignedTeam,
                )
                players[pid] = entry
                conn = ClientConn(pid, socket, writer)
                clients[pid] = conn
                roomJson = buildRoomJsonLocked()
            }

            conn.send(
                JSONObject().apply {
                    put("type", "room_joined")
                    put("playerId", entry.id)
                    put("room", roomJson)
                }.toString(),
            )
            broadcastRoomUpdate()

            while (!socket.isClosed && !destroyed.get() && isHostMode) {
                val line = reader.readLine() ?: break
                if (line.isBlank()) continue
                val msg = try {
                    JSONObject(line)
                } catch (_: Exception) {
                    continue
                }
                when (msg.optString("type")) {
                    "player_state" -> {
                        val p = players[entry.id] ?: continue
                        val now = System.currentTimeMillis()
                        val prev = lastRelayMs[entry.id] ?: 0L
                        applyIncomingState(p, msg)
                        if (now - prev >= 35L) {
                            lastRelayMs[entry.id] = now
                            val relay = JSONObject().apply {
                                put("type", "player_state")
                                put("player", p.toJson())
                            }
                            emitEvent(relay)
                            broadcastToClients(relay.toString(), excludeId = entry.id)
                        }
                    }

                    "steal_request" -> {
                        val targetId = msg.optString("targetId")
                        if (targetId.isNotEmpty()) {
                            handleStealOnHost(entry.id, targetId)
                        }
                    }

                    "laser_attack" -> {
                        val targetId = msg.optString("targetId")
                        if (targetId.isNotEmpty()) {
                            handleLaserAttackOnHost(entry.id, targetId)
                        }
                    }

                    "update_profile" -> {
                        val p = players[entry.id] ?: continue
                        synchronized(roomLock) {
                            if (msg.has("alias")) p.alias = sanitizeAlias(msg.optString("alias"))
                            if (msg.has("skinId")) p.skinId = sanitizeSkinId(msg.optString("skinId"))
                        }
                        broadcastRoomUpdate()
                    }

                    "leave_room" -> break
                }
            }
        } catch (_: Exception) {
            // Desconexión esperada
        } finally {
            val pid = assignedId
            if (pid != null) {
                clients.remove(pid)?.closeQuietly()
                players.remove(pid)
                lastRelayMs.remove(pid)
                if (isHostMode) {
                    broadcastRoomUpdate()
                }
            }
            try {
                socket.close()
            } catch (_: Exception) {
            }
        }
    }

    private fun handleStealOnHost(thiefId: String, targetId: String) {
        if (thiefId == targetId) return
        val event: JSONObject
        synchronized(roomLock) {
            if (roomStatus != "playing") return
            val thief = players[thiefId] ?: return
            val target = players[targetId] ?: return
            if (!thief.alive || !target.alive) return
            val stolen = target.activePowerUp ?: return
            val pairKey = if (thiefId < targetId) "$thiefId|$targetId" else "$targetId|$thiefId"
            val now = System.currentTimeMillis()
            val blockedUntil = stealCooldowns[pairKey] ?: 0L
            if (now < blockedUntil) return

            target.activePowerUp = null
            thief.activePowerUp = stolen
            stealCooldowns[pairKey] = now + STEAL_COOLDOWN_MS

            event = JSONObject().apply {
                put("type", "steal_confirmed")
                put("thiefId", thief.id)
                put("thiefAlias", thief.alias)
                put("targetId", target.id)
                put("targetAlias", target.alias)
                put("powerType", stolen)
            }
        }
        emitEvent(event)
        broadcastToClients(event.toString())
    }

    private fun handleLaserAttackOnHost(attackerId: String, targetId: String) {
        if (attackerId == targetId) return
        val event: JSONObject
        synchronized(roomLock) {
            if (roomStatus != "playing") return
            val attacker = players[attackerId] ?: return
            if (!players.containsKey(targetId)) return
            event = JSONObject().apply {
                put("type", "laser_hit")
                put("attackerId", attacker.id)
                put("attackerAlias", attacker.alias)
                put("targetId", targetId)
            }
        }
        emitEvent(event)
        broadcastToClients(event.toString())
    }

    private fun applyIncomingState(p: PlayerEntry, msg: JSONObject) {
        if (msg.has("y")) p.y = msg.optDouble("y", p.y).coerceIn(-40.0, 600.0)
        if (msg.has("vy")) p.vy = msg.optDouble("vy", p.vy).coerceIn(-900.0, 900.0)
        if (msg.has("angle")) p.angle = msg.optDouble("angle", p.angle).coerceIn(-2.0, 2.5)
        if (msg.has("score")) p.score = msg.optInt("score", p.score).coerceIn(0, 99999)
        if (msg.has("alive")) p.alive = msg.optBoolean("alive", p.alive)
        if (msg.has("lives")) p.lives = msg.optInt("lives", p.lives).coerceIn(0, 5)
        if (msg.has("team")) {
            val t = msg.optString("team")
            if (t == "blue" || t == "red") p.team = t
        }
        if (msg.has("raceProgress")) p.raceProgress = msg.optDouble("raceProgress", p.raceProgress).coerceIn(0.0, 4.0)
        if (msg.has("raceLap")) p.raceLap = msg.optInt("raceLap", p.raceLap).coerceIn(1, 3)
        if (msg.has("raceFinished")) p.raceFinished = msg.optBoolean("raceFinished", p.raceFinished)
        if (msg.has("raceFinishMs")) p.raceFinishMs = msg.optLong("raceFinishMs", p.raceFinishMs).coerceAtLeast(0L)
        if (msg.has("skinId")) p.skinId = sanitizeSkinId(msg.optString("skinId"))
        if (msg.has("activePowerUp")) {
            val raw = if (msg.isNull("activePowerUp")) "" else msg.optString("activePowerUp")
            p.activePowerUp = if (raw in VALID_POWERS) raw else null
        }
        p.lastUpdateMs = System.currentTimeMillis()
    }

    private fun buildRoomJsonLocked(): JSONObject = JSONObject().apply {
        put("code", roomCode)
        put("hostId", selfId)
        if (hostIp.isNotEmpty()) put("hostIp", hostIp)
        put("status", roomStatus)
        put("gameMode", roomGameMode)
        if (roomRaceLevelIndex >= 0) put("raceLevelIndex", roomRaceLevelIndex)
        put("raceRandom", roomRaceRandom)
        put("seed", matchSeed)
        val arr = JSONArray()
        players.values.sortedByDescending { it.isHost }.forEach { arr.put(it.toJson()) }
        put("players", arr)
    }

    private fun broadcastRoomUpdate() {
        val roomJson: JSONObject
        synchronized(roomLock) {
            if (!isHostMode || roomCode.isEmpty()) return
            roomJson = buildRoomJsonLocked()
        }
        val msg = JSONObject().apply {
            put("type", "room_update")
            put("room", roomJson)
        }
        emitEvent(msg)
        broadcastToClients(msg.toString())
    }

    private fun broadcastToClients(jsonLine: String, excludeId: String? = null) {
        clients.values.forEach { conn ->
            if (excludeId != null && conn.playerId == excludeId) return@forEach
            conn.send(jsonLine)
        }
    }

    private fun sendToHost(jsonLine: String) {
        synchronized(clientWriteLock) {
            val w = clientWriter ?: return
            try {
                w.write(jsonLine)
                w.newLine()
                w.flush()
            } catch (_: Exception) {
            }
        }
    }

    private fun leaveRoomInternal(emitLeft: Boolean) {
        val wasHost: Boolean
        val oldServer: ServerSocket?
        val oldClient: Socket?
        val oldClients: List<ClientConn>

        synchronized(roomLock) {
            wasHost = isHostMode
            oldServer = serverSocket
            serverSocket = null
            oldClient = clientSocket
            clientSocket = null
            clientWriter = null
            oldClients = clients.values.toList()
            clients.clear()
            players.clear()
            stealCooldowns.clear()
            lastRelayMs.clear()
            isHostMode = false
            roomCode = ""
            roomStatus = "lobby"
        }

        if (wasHost) {
            val leftMsg = JSONObject().put("type", "room_left").toString()
            oldClients.forEach {
                it.send(leftMsg)
                it.closeQuietly()
            }
            try {
                oldServer?.close()
            } catch (_: Exception) {
            }
        } else if (oldClient != null) {
            try {
                oldClient.close()
            } catch (_: Exception) {
            }
        }

        if (emitLeft && !destroyed.get()) {
            emitEvent(JSONObject().put("type", "room_left"))
        }
    }

    private fun emitError(code: String) {
        emitEvent(JSONObject().put("type", "error").put("code", code))
    }

    private fun emitEvent(obj: JSONObject) {
        if (destroyed.get()) return
        val quoted = JSONObject.quote(obj.toString())
        webView.post {
            if (!destroyed.get()) {
                webView.evaluateJavascript(
                    "window.__PIXEL_WING_LAN_EVENT__ && window.__PIXEL_WING_LAN_EVENT__($quoted);",
                    null,
                )
            }
        }
    }

    private fun findLocalIpv4(): String {
        return try {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return ""
            val fallback = mutableListOf<String>()
            while (interfaces.hasMoreElements()) {
                val iface = interfaces.nextElement()
                if (!iface.isUp || iface.isLoopback) continue
                val addrs = iface.inetAddresses
                while (addrs.hasMoreElements()) {
                    val addr = addrs.nextElement()
                    if (addr is Inet4Address && !addr.isLoopbackAddress && addr.isSiteLocalAddress) {
                        val ip = addr.hostAddress ?: continue
                        val name = iface.name.lowercase()
                        if (name.contains("wlan") || name.contains("ap") || name.contains("wifi") || name.contains("softap") || name.contains("swlan") || name.contains("p2p") || name.contains("rndis")) {
                            return ip
                        }
                        fallback.add(ip)
                    }
                }
            }
            fallback.firstOrNull().orEmpty()
        } catch (_: Exception) {
            ""
        }
    }

    private fun pickColorLocked(): String {
        val used = players.values.map { it.color }.toSet()
        for (c in PALETTE) {
            if (c !in used) return c
        }
        return PALETTE[players.size % PALETTE.size]
    }

    private fun normalizeHostIp(raw: String?): String {
        var ip = raw?.trim().orEmpty()
        ip = ip.removePrefix("http://").removePrefix("https://").removePrefix("ws://").removePrefix("wss://")
        ip = ip.substringBefore("/").substringBefore(":").trim()
        return ip
    }

    private fun sanitizeAlias(raw: String?): String {
        val cleaned = raw?.trim().orEmpty().replace(Regex("[\\r\\n\\t]"), "").take(16)
        return cleaned.ifEmpty { "Player" }
    }

    private fun sanitizeSkinId(raw: String?): String {
        val allowed = setOf(
            "classic", "crimson", "emerald", "sapphire", "gold", "santa", "reindeer", "snowman",
            "phoenix", "celestial", "cup", "mug", "chalice", "dice",
            "monarch", "reactor", "arachnid", "stormer", "bones", "dealer", "jester",
            "angry_red", "angry_yellow", "angry_black", "angry_blue"
        )
        val cleaned = raw?.trim().orEmpty()
        return if (cleaned in allowed) cleaned else "classic"
    }

    private fun generateRoomCode(): String {
        val sb = StringBuilder(4)
        repeat(4) {
            sb.append(CODE_CHARS[rng.nextInt(CODE_CHARS.length)])
        }
        return sb.toString()
    }

    private fun randomHex(len: Int): String {
        val hex = "0123456789abcdef"
        val sb = StringBuilder(len)
        repeat(len) {
            sb.append(hex[rng.nextInt(hex.length)])
        }
        return sb.toString()
    }
}
