package com.pixelwing.game

import android.app.Activity
import android.webkit.WebView
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject

/**
 * Autenticación nativa con Google en Android mediante Credential Manager.
 * Devuelve un Google idToken al WebView para iniciar sesión en la misma sesión
 * de Firebase Auth JS que ya sincroniza Firestore y el Top 25.
 */
class PixelWingAuthManager(
    private val activity: Activity,
    private val webView: WebView,
) {
    private val credentialManager = CredentialManager.create(activity)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    fun signInWithGoogle(customServerClientId: String?) {
        val serverClientId = customServerClientId?.trim().takeIf { !it.isNullOrEmpty() }
            ?: activity.getString(R.string.default_web_client_id).trim()

        if (serverClientId.isEmpty()) {
            emitResult(ok = false, code = "CONFIG_ERROR")
            return
        }

        val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(serverClientId)
            .setAutoSelectEnabled(false)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        scope.launch {
            try {
                val result = credentialManager.getCredential(
                    request = request,
                    context = activity,
                )
                val credential = result.credential
                if (credential is CustomCredential &&
                    credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                ) {
                    val tokenCred = GoogleIdTokenCredential.createFrom(credential.data)
                    emitResult(ok = true, idToken = tokenCred.idToken)
                } else {
                    emitResult(ok = false, code = "ERROR")
                }
            } catch (_: GetCredentialCancellationException) {
                emitResult(ok = false, code = "CANCELLED")
            } catch (_: NoCredentialException) {
                emitResult(ok = false, code = "NO_CREDENTIAL")
            } catch (_: GoogleIdTokenParsingException) {
                emitResult(ok = false, code = "CONFIG_ERROR")
            } catch (err: GetCredentialException) {
                val msg = err.message.orEmpty().lowercase()
                val code = if (msg.contains("developer") || msg.contains("sha") || msg.contains("10")) {
                    "CONFIG_ERROR"
                } else {
                    "ERROR"
                }
                emitResult(ok = false, code = code)
            } catch (_: Exception) {
                emitResult(ok = false, code = "ERROR")
            }
        }
    }

    fun signOutGoogle() {
        scope.launch {
            try {
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            } catch (_: Exception) {
                // Ignorar si no había credencial activa en Credential Manager
            }
        }
    }

    fun shutdown() {
        scope.cancel()
    }

    private fun emitResult(ok: Boolean, idToken: String? = null, code: String? = null) {
        val payload = JSONObject().apply {
            put("ok", ok)
            if (idToken != null) put("idToken", idToken)
            if (code != null) put("code", code)
        }
        val quoted = JSONObject.quote(payload.toString())
        webView.post {
            webView.evaluateJavascript(
                "window.__PIXEL_WING_AUTH_EVENT__ && window.__PIXEL_WING_AUTH_EVENT__($quoted);",
                null,
            )
        }
    }
}
