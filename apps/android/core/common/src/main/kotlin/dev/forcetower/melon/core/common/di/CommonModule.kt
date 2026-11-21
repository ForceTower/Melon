package dev.forcetower.melon.core.common.di

import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.common.ForegroundSignalImpl
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
internal object CommonModule {
    @Provides
    @Singleton
    fun foregroundSignal(): ForegroundSignal = ForegroundSignalImpl()
}
