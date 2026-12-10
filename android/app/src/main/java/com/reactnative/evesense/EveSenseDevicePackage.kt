package com.reactnative.evesense

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/** Registers the in-app legacy modules (served through the New Architecture interop layer). */
class EveSenseDevicePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    when (name) {
      EveSenseDeviceModule.NAME -> EveSenseDeviceModule(reactContext)
      EveSenseCryptoModule.NAME -> EveSenseCryptoModule(reactContext)
      EveSenseCaptureModule.NAME -> EveSenseCaptureModule(reactContext)
      else -> null
    }

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    listOf(
      EveSenseDeviceModule.NAME to EveSenseDeviceModule::class.java.name,
      EveSenseCryptoModule.NAME to EveSenseCryptoModule::class.java.name,
      EveSenseCaptureModule.NAME to EveSenseCaptureModule::class.java.name,
    ).associate { (name, className) ->
      name to
        ReactModuleInfo(
          name,
          className,
          false, // canOverrideExistingModule
          false, // needsEagerInit
          false, // isCxxModule
          false, // isTurboModule
        )
    }
  }
}
