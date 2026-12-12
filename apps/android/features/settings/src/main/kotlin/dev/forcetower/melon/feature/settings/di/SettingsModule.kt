package dev.forcetower.melon.feature.settings.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.feature.settings.data.repository.AppIconUnlockRepositoryImpl
import dev.forcetower.melon.feature.settings.data.repository.SettingsRepositoryImpl
import dev.forcetower.melon.feature.settings.domain.repository.AppIconUnlockRepository
import dev.forcetower.melon.feature.settings.domain.repository.SettingsRepository

@Module
@InstallIn(SingletonComponent::class)
internal interface SettingsModule {
    @Binds
    fun bindSettingsRepository(impl: SettingsRepositoryImpl): SettingsRepository

    @Binds
    fun bindAppIconUnlockRepository(impl: AppIconUnlockRepositoryImpl): AppIconUnlockRepository
}
