package dev.forcetower.melon.core.logging

import co.touchlab.kermit.LogWriter
import co.touchlab.kermit.Severity
import timber.log.Timber

internal class TimberLogWriter : LogWriter() {
    override fun log(
        severity: Severity,
        message: String,
        tag: String,
        throwable: Throwable?,
    ) {
        val tree = Timber.tag(tag)
        when (severity) {
            Severity.Verbose -> tree.v(throwable, message)
            Severity.Debug -> tree.d(throwable, message)
            Severity.Info -> tree.i(throwable, message)
            Severity.Warn -> tree.w(throwable, message)
            Severity.Error -> tree.e(throwable, message)
            Severity.Assert -> tree.wtf(throwable, message)
        }
    }
}
