package dev.forcetower.melon.core.session.di

import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.network.AuthTokenSource
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.network.TokenRefresher
import dev.forcetower.melon.core.session.data.MachineIdSourceImpl
import dev.forcetower.melon.core.session.data.SessionStoreImpl
import dev.forcetower.melon.core.session.data.TokenRefresherImpl
import dev.forcetower.melon.core.session.domain.SessionStore
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

@Module
@InstallIn(SingletonComponent::class)
internal interface SessionModule {
    @Binds
    fun bindSessionStore(impl: SessionStoreImpl): SessionStore

    @Binds
    fun bindAuthTokenSource(impl: SessionStoreImpl): AuthTokenSource

    @Binds
    fun bindTokenRefresher(impl: TokenRefresherImpl): TokenRefresher

    @Binds
    fun bindMachineIdSource(impl: MachineIdSourceImpl): MachineIdSource

    companion object {
        @Provides
        @Singleton
        fun applicationScope(): CoroutineScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    }
}
