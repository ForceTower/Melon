package dev.forcetower.melon.core.sync.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.sync.data.repository.MirrorRepositoryImpl
import dev.forcetower.melon.core.sync.data.repository.SyncStateRepositoryImpl
import dev.forcetower.melon.core.sync.domain.repository.MirrorRepository
import dev.forcetower.melon.core.sync.domain.repository.SyncStateRepository

@Module
@InstallIn(SingletonComponent::class)
internal interface SyncModule {
    @Binds
    fun bindMirrorRepository(impl: MirrorRepositoryImpl): MirrorRepository

    @Binds
    fun bindSyncStateRepository(impl: SyncStateRepositoryImpl): SyncStateRepository
}
