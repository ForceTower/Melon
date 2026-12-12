package dev.forcetower.unes.di

import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.unes.BuildConfig
import dev.forcetower.unes.wear.NoWatchCompanion
import dev.forcetower.unes.wear.WatchCompanion
import dev.forcetower.unes.wear.WearableWatchCompanion
import javax.inject.Provider
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
internal object WearModule {
    // Scenario journeys run the same on a device with a watch paired.
    @Provides
    @Singleton
    fun provideWatchCompanion(wearable: Provider<WearableWatchCompanion>): WatchCompanion =
        if (BuildConfig.SCENARIO) NoWatchCompanion else wearable.get()
}
