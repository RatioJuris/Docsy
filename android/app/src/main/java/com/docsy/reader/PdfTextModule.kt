package com.docsy.reader

import android.net.Uri
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import java.io.File
import java.io.FileInputStream
import java.util.concurrent.Executors

/**
 * Extracts selectable plain text from PDF pages offline using PDFBox-Android.
 */
class PdfTextModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()

    @Volatile
    private var initialized = false

    override fun getName(): String = "DocsyPdfText"

    @ReactMethod
    fun extractPageText(uriString: String, pageNumber: Int, promise: Promise) {
        executor.execute {
            try {
                if (!initialized) {
                    PDFBoxResourceLoader.init(reactApplicationContext)
                    initialized = true
                }

                val uri = Uri.parse(uriString)
                val inputStream = if (uri.scheme == "content") {
                    reactApplicationContext.contentResolver.openInputStream(uri)
                } else {
                    val path = uri.path ?: uriString.removePrefix("file://")
                    FileInputStream(File(path))
                }

                if (inputStream == null) {
                    promise.reject("OPEN_FAILED", "Unable to open PDF file.")
                    return@execute
                }

                inputStream.use { stream ->
                    PDDocument.load(stream).use { doc ->
                        val total = doc.numberOfPages
                        if (total <= 0) {
                            promise.resolve("")
                            return@execute
                        }
                        val targetPage = pageNumber.coerceIn(1, total)
                        val stripper = PDFTextStripper().apply {
                            sortByPosition = true
                            startPage = targetPage
                            endPage = targetPage
                        }
                        val text = stripper.getText(doc) ?: ""
                        promise.resolve(text.trim())
                    }
                }
            } catch (e: Exception) {
                promise.reject("EXTRACT_FAILED", e.message ?: "Unable to extract PDF text.", e)
            }
        }
    }
}
