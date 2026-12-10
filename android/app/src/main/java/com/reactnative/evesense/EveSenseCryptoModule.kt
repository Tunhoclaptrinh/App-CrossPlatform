package com.reactnative.evesense

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.security.KeyStore
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

/**
 * Real cryptography for EveSense (replaces the old XOR "AESP256" helper):
 * SecureRandom, SHA-256, HMAC-SHA256, AES-256-GCM, PBKDF2 and a small vault whose
 * entries are encrypted with a non-exportable AES key in the Android Keystore.
 * All binary values cross the bridge as standard Base64 (NO_WRAP).
 */
class EveSenseCryptoModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  override fun getName() = NAME

  private val random = SecureRandom()

  private fun b64(bytes: ByteArray): String = Base64.encodeToString(bytes, Base64.NO_WRAP)

  private fun unb64(value: String): ByteArray = Base64.decode(value, Base64.NO_WRAP)

  private inline fun settle(promise: Promise, block: () -> Any?) {
    try {
      promise.resolve(block())
    } catch (error: Exception) {
      promise.reject("crypto_error", error.message ?: "crypto_error", error)
    }
  }

  @ReactMethod
  fun randomBytes(count: Double, promise: Promise) = settle(promise) {
    val size = count.toInt()
    require(size in 1..1024) { "invalid_size" }
    ByteArray(size).also(random::nextBytes).let(::b64)
  }

  @ReactMethod
  fun sha256(text: String, promise: Promise) = settle(promise) {
    b64(MessageDigest.getInstance("SHA-256").digest(text.toByteArray(Charsets.UTF_8)))
  }

  /** Lower-case hex HMAC-SHA256 of the UTF-8 message with the UTF-8 key. */
  @ReactMethod
  fun hmacSha256Hex(key: String, message: String, promise: Promise) = settle(promise) {
    val mac = Mac.getInstance("HmacSHA256")
    mac.init(SecretKeySpec(key.toByteArray(Charsets.UTF_8), "HmacSHA256"))
    mac.doFinal(message.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
  }

  /** PBKDF2-HMAC-SHA256 → 32-byte key (Base64). */
  @ReactMethod
  fun pbkdf2(password: String, salt: String, iterations: Double, promise: Promise) = settle(promise) {
    val spec = PBEKeySpec(password.toCharArray(), unb64(salt), iterations.toInt(), 256)
    b64(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded)
  }

  /** AES-256-GCM with a 32-byte Base64 key; returns { iv, ciphertext, tag } (Base64). */
  @ReactMethod
  fun aesGcmEncrypt(key: String, plaintext: String, aad: String, promise: Promise) = settle(promise) {
    val rawKey = unb64(key)
    require(rawKey.size == 32) { "invalid_key" }
    val iv = ByteArray(12).also(random::nextBytes)
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(rawKey, "AES"), GCMParameterSpec(128, iv))
    cipher.updateAAD(aad.toByteArray(Charsets.UTF_8))
    val sealed = cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8))
    val cut = sealed.size - 16
    Arguments.createMap().apply {
      putString("iv", b64(iv))
      putString("ciphertext", b64(sealed.copyOfRange(0, cut)))
      putString("tag", b64(sealed.copyOfRange(cut, sealed.size)))
    }
  }

  /** Rejects (crypto_error) when the key, AAD or tag does not match. */
  @ReactMethod
  fun aesGcmDecrypt(key: String, iv: String, ciphertext: String, tag: String, aad: String, promise: Promise) =
    settle(promise) {
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(unb64(key), "AES"), GCMParameterSpec(128, unb64(iv)))
      cipher.updateAAD(aad.toByteArray(Charsets.UTF_8))
      String(cipher.doFinal(unb64(ciphertext) + unb64(tag)), Charsets.UTF_8)
    }

  // ---- Keystore-backed vault -----------------------------------------------

  private val prefs by lazy { context.getSharedPreferences(VAULT_PREFS, Context.MODE_PRIVATE) }

  private fun vaultKey(): SecretKey {
    val store = KeyStore.getInstance(KEYSTORE).apply { load(null) }
    (store.getEntry(VAULT_ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
    generator.init(
      KeyGenParameterSpec.Builder(
        VAULT_ALIAS,
        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
      )
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .build(),
    )
    return generator.generateKey()
  }

  @ReactMethod
  fun vaultSet(name: String, value: String, promise: Promise) = settle(promise) {
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.ENCRYPT_MODE, vaultKey())
    val sealed = cipher.doFinal(value.toByteArray(Charsets.UTF_8))
    prefs.edit().putString(name, "${b64(cipher.iv)}:${b64(sealed)}").commit()
    true
  }

  @ReactMethod
  fun vaultGet(name: String, promise: Promise) = settle(promise) {
    val stored = prefs.getString(name, null) ?: return@settle null
    val (iv, sealed) = stored.split(":", limit = 2)
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.DECRYPT_MODE, vaultKey(), GCMParameterSpec(128, unb64(iv)))
    String(cipher.doFinal(unb64(sealed)), Charsets.UTF_8)
  }

  @ReactMethod
  fun vaultDelete(name: String, promise: Promise) = settle(promise) {
    prefs.edit().remove(name).commit()
    true
  }

  companion object {
    const val NAME = "EveSenseCrypto"
    private const val KEYSTORE = "AndroidKeyStore"
    private const val VAULT_ALIAS = "evesense_vault_v1"
    private const val VAULT_PREFS = "evesense_vault"
  }
}
