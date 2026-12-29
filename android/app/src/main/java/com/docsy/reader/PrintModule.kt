package com.docsy.reader

import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

/**
 * Native bridge to Android's system PrintManager for both HTML documents
 * (text, code, Markdown, Office, images) and raw PDF files.
 */
class PrintModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "DocsyPrint"

    @ReactMethod
    fun printHtml(html: String, jobName: String, promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null || activity.isFinishing || activity.isDestroyed) {
            promise.reject("NO_ACTIVITY", "No active window available for printing.")
            return
        }

        activity.runOnUiThread {
            try {
                val manager = activity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                if (manager == null) {
                    promise.reject("NO_PRINT_SERVICE", "Android PrintManager is unavailable.")
                    return@runOnUiThread
                }

                val printView = WebView(activity)
                activePrintView = printView
                printView.settings.javaScriptEnabled = false
                printView.settings.allowFileAccess = false
                printView.settings.allowContentAccess = false

                var settled = false
                printView.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        if (settled) return
                        settled = true
                        try {
                            val target = view ?: run {
                                promise.reject("PRINT_ERROR", "Print WebView unavailable.")
                                return
                            }
                            val adapter = target.createPrintDocumentAdapter(jobName)
                            manager.print(jobName, adapter, PrintAttributes.Builder().build())
                            promise.resolve(null)
                        } catch (e: Exception) {
                            promise.reject("PRINT_ERROR", e.message ?: "Failed to start print job.", e)
                        }
                    }

                    override fun onReceivedError(
                        view: WebView?,
                        request: WebResourceRequest?,
                        error: WebResourceError?
                    ) {
                        if (settled) return
                        settled = true
                        promise.reject(
                            "PRINT_LOAD_ERROR",
                            error?.description?.toString() ?: "Failed to render print preview."
                        )
                    }
                }

                printView.loadDataWithBaseURL(
                    "https://docsy.local/",
                    html,
                    "text/html",
                    "UTF-8",
                    null
                )
            } catch (e: Exception) {
                promise.reject("PRINT_ERROR", e.message ?: "Failed to prepare HTML print.", e)
            }
        }
    }

    @ReactMethod
    fun printPdf(uriString: String, jobName: String, promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null || activity.isFinishing || activity.isDestroyed) {
            promise.reject("NO_ACTIVITY", "No active window available for printing.")
            return
        }

        activity.runOnUiThread {
            try {
                val manager = activity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                if (manager == null) {
                    promise.reject("NO_PRINT_SERVICE", "Android PrintManager is unavailable.")
                    return@runOnUiThread
                }

                val uri = Uri.parse(uriString)
                val adapter = object : PrintDocumentAdapter() {
                    override fun onLayout(
                        oldAttributes: PrintAttributes?,
                        newAttributes: PrintAttributes,
                        cancellationSignal: CancellationSignal?,
                        callback: LayoutResultCallback,
                        extras: Bundle?
                    ) {
                        if (cancellationSignal?.isCanceled == true) {
                            callback.onLayoutCancelled()
                            return
                        }
                        val info = PrintDocumentInfo.Builder(jobName)
                            .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                            .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
                            .build()
                        callback.onLayoutFinished(info, true)
                    }

                    override fun onWrite(
                        pages: Array<out PageRange>?,
                        destination: ParcelFileDescriptor,
                        cancellationSignal: CancellationSignal?,
                        callback: WriteResultCallback
                    ) {
                        try {
                            val inputStream = if (uri.scheme == "content") {
                                activity.contentResolver.openInputStream(uri)
                            } else {
                                val path = uri.path ?: uriString.removePrefix("file://")
                                FileInputStream(File(path))
                            }
                            if (inputStream == null) {
                                callback.onWriteFailed("Unable to open PDF file for printing.")
                                return
                            }
                            inputStream.use { input ->
                                FileOutputStream(destination.fileDescriptor).use { output ->
                                    val buffer = ByteArray(16384)
                                    while (true) {
                                        if (cancellationSignal?.isCanceled == true) {
                                            callback.onWriteCancelled()
                                            return
                                        }
                                        val read = input.read(buffer)
                                        if (read < 0) break
                                        output.write(buffer, 0, read)
                                    }
                                    output.flush()
                                }
                            }
                            callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
                        } catch (e: Exception) {
                            callback.onWriteFailed(e.message ?: "Failed to write PDF print output.")
                        }
                    }
                }

                manager.print(jobName, adapter, PrintAttributes.Builder().build())
                promise.resolve(null)
            } catch (e: Exception) {
                promise.reject("PRINT_ERROR", e.message ?: "Failed to start PDF print job.", e)
            }
        }
    }

    companion object {
        private var activePrintView: WebView? = null
    }
}
