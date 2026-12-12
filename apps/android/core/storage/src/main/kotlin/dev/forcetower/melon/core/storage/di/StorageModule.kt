package dev.forcetower.melon.core.storage.di

import android.content.Context
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.storage.AppIconUnlockStore
import dev.forcetower.melon.core.storage.DataStoreAppIconUnlockStore
import dev.forcetower.melon.core.storage.DataStoreKeyValueStorage
import dev.forcetower.melon.core.storage.KeyValueStorage
import dev.forcetower.melon.core.storage.melonDataStore
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
internal object StorageModule {
    @Provides
    @Singleton
    fun keyValueStorage(@ApplicationContext context: Context): KeyValueStorage =
        DataStoreKeyValueStorage(context.melonDataStore)

    @Provides
    @Singleton
    fun appIconUnlockStore(@ApplicationContext context: Context): AppIconUnlockStore =
        DataStoreAppIconUnlockStore(context.melonDataStore)
}
