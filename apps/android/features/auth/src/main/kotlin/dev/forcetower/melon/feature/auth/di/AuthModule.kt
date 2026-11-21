package dev.forcetower.melon.feature.auth.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.feature.auth.data.repository.AuthRepositoryImpl
import dev.forcetower.melon.feature.auth.data.repository.PasskeyRepositoryImpl
import dev.forcetower.melon.feature.auth.data.repository.RestoreKeyRepositoryImpl
import dev.forcetower.melon.feature.auth.domain.repository.AuthRepository
import dev.forcetower.melon.feature.auth.domain.repository.PasskeyRepository
import dev.forcetower.melon.feature.auth.domain.repository.RestoreKeyRepository

@Module
@InstallIn(SingletonComponent::class)
internal interface AuthModule {
    @Binds
    fun bindAuthRepository(impl: AuthRepositoryImpl): AuthRepository

    @Binds
    fun bindPasskeyRepository(impl: PasskeyRepositoryImpl): PasskeyRepository

    @Binds
    fun bindRestoreKeyRepository(impl: RestoreKeyRepositoryImpl): RestoreKeyRepository
}
