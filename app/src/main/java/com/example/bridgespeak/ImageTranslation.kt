package com.example.bridgespeak

import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.tensorflow.lite.Interpreter
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.channels.FileChannel
import java.util.*

private const val IMG_SIZE = 50

private val NavyDark = Color(0xFF001A3D)
private val NavyMid = Color(0xFF003366)
private val NavyLight = Color(0xFF0055AA)
private val White = Color(0xFFFFFFFF)
private val BackgroundGray = Color(0xFFF0F4FA)
private val TextGray = Color(0xFF8A97AA)
private val DividerColor = Color(0xFFE0E8F0)
private val DisabledGray = Color(0xFFB0BEC5)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ImageTranslationScreen() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var selectedBitmap by remember { mutableStateOf<Bitmap?>(null) }
    var detectedLetter by remember { mutableStateOf<String?>(null) }
    var confidence by remember { mutableStateOf("") }
    var isProcessing by remember { mutableStateOf(false) }
    var tts by remember { mutableStateOf<TextToSpeech?>(null) }

    DisposableEffect(Unit) {
        tts = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) tts?.language = Locale.US
        }
        onDispose { tts?.shutdown() }
    }

    val galleryLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri ->
        if (uri != null) {
            selectedBitmap = uriToBitmap(context, uri)
            detectedLetter = null
            confidence = ""
        }
    }

    val cameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicturePreview()
    ) { bitmap ->
        if (bitmap != null) {
            selectedBitmap = bitmap
            detectedLetter = null
            confidence = ""
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        "Sign Translator",
                        color = White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 20.sp
                    )
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = NavyDark)
            )
        },
        containerColor = BackgroundGray
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .padding(horizontal = 20.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {

            // Image Preview Card
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(240.dp),
                shape = RoundedCornerShape(20.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
                colors = CardDefaults.cardColors(containerColor = White)
            ) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    if (selectedBitmap != null) {
                        Image(
                            bitmap = selectedBitmap!!.asImageBitmap(),
                            contentDescription = "Selected image",
                            modifier = Modifier
                                .fillMaxSize()
                                .clip(RoundedCornerShape(20.dp)),
                            contentScale = ContentScale.Crop
                        )
                    } else {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(64.dp)
                                    .clip(CircleShape)
                                    .background(BackgroundGray),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CameraAlt,
                                    contentDescription = null,
                                    tint = TextGray,
                                    modifier = Modifier.size(32.dp)
                                )
                            }
                            Text(
                                "No image selected",
                                fontSize = 14.sp,
                                color = TextGray,
                                fontWeight = FontWeight.Medium
                            )
                            Text(
                                "Upload or take a photo to begin",
                                fontSize = 12.sp,
                                color = TextGray.copy(alpha = 0.7f)
                            )
                        }
                    }
                }
            }

            // Gallery and Camera Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Button(
                    onClick = { galleryLauncher.launch("image/*") },
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = NavyMid,
                        contentColor = White,
                        disabledContainerColor = DisabledGray,
                        disabledContentColor = White
                    ),
                    enabled = !isProcessing
                ) {
                    Icon(
                        imageVector = Icons.Default.FolderOpen,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                        tint = White
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        "Gallery",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = White
                    )
                }

                Button(
                    onClick = { cameraLauncher.launch(null) },
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = NavyMid,
                        contentColor = White,
                        disabledContainerColor = DisabledGray,
                        disabledContentColor = White
                    ),
                    enabled = !isProcessing
                ) {
                    Icon(
                        imageVector = Icons.Default.CameraAlt,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                        tint = White
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        "Camera",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = White
                    )
                }
            }

            // Translate Button
            Button(
                onClick = {
                    val bitmap = selectedBitmap ?: return@Button
                    scope.launch {
                        isProcessing = true
                        detectedLetter = null
                        confidence = ""

                        val (letter, conf) = withContext(Dispatchers.IO) {
                            classifyImage(context, bitmap)
                        }

                        detectedLetter = letter
                        confidence = conf
                        isProcessing = false
                    }
                },
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = NavyLight,
                    contentColor = White,
                    disabledContainerColor = DisabledGray,
                    disabledContentColor = White
                ),
                enabled = selectedBitmap != null && !isProcessing
            ) {
                if (isProcessing) {
                    CircularProgressIndicator(
                        color = White,
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        "Analyzing...",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = White
                    )
                } else {
                    Text(
                        "Translate Sign",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = White
                    )
                }
            }

            // Result Card
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(20.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
                colors = CardDefaults.cardColors(containerColor = White)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        "DETECTED LETTER",
                        fontSize = 11.sp,
                        color = TextGray,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 2.sp
                    )

                    HorizontalDivider(color = DividerColor, thickness = 1.dp)

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(100.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        if (detectedLetter != null) {
                            Text(
                                text = detectedLetter!!,
                                fontSize = 88.sp,
                                fontWeight = FontWeight.Bold,
                                color = NavyDark,
                                textAlign = TextAlign.Center
                            )
                        } else {
                            Text(
                                text = "—",
                                fontSize = 64.sp,
                                fontWeight = FontWeight.Light,
                                color = DividerColor,
                                textAlign = TextAlign.Center
                            )
                        }
                    }

                    if (confidence.isNotEmpty()) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(20.dp))
                                .background(
                                    if (confidence.contains("Low"))
                                        Color(0xFFFFF3E0)
                                    else
                                        Color(0xFFE8F5E9)
                                )
                                .padding(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = confidence,
                                fontSize = 13.sp,
                                color = if (confidence.contains("Low"))
                                    Color(0xFFE65100)
                                else
                                    Color(0xFF2E7D32),
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    } else {
                        Text(
                            text = "Result will appear here",
                            fontSize = 13.sp,
                            color = TextGray
                        )
                    }

                    HorizontalDivider(color = DividerColor, thickness = 1.dp)

                    Button(
                        onClick = {
                            tts?.speak(detectedLetter, TextToSpeech.QUEUE_FLUSH, null, null)
                        },
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = NavyDark,
                            contentColor = White,
                            disabledContainerColor = DisabledGray,
                            disabledContentColor = White
                        ),
                        enabled = detectedLetter != null && !isProcessing
                    ) {
                        Icon(
                            imageVector = Icons.Default.VolumeUp,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp),
                            tint = White
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            "Speak Result",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = White
                        )
                    }
                }
            }
        }
    }
}

private fun classifyImage(context: Context, bitmap: Bitmap): Pair<String, String> {
    return try {
        val labels = context.assets.open("asl_labels.txt")
            .bufferedReader()
            .readLines()
            .filter { it.isNotBlank() }

        val fileDescriptor = context.assets.openFd("asl_model.tflite")
        val inputStream = FileInputStream(fileDescriptor.fileDescriptor)
        val modelBuffer = inputStream.channel.map(
            FileChannel.MapMode.READ_ONLY,
            fileDescriptor.startOffset,
            fileDescriptor.declaredLength
        )
        val interpreter = Interpreter(modelBuffer)

        val resizedBitmap = Bitmap.createScaledBitmap(bitmap, IMG_SIZE, IMG_SIZE, true)
        val argbBitmap = resizedBitmap.copy(Bitmap.Config.ARGB_8888, false)

        val inputBuffer = ByteBuffer.allocateDirect(1 * IMG_SIZE * IMG_SIZE * 3 * 4)
            .order(ByteOrder.nativeOrder())

        val intValues = IntArray(IMG_SIZE * IMG_SIZE)
        argbBitmap.getPixels(intValues, 0, IMG_SIZE, 0, 0, IMG_SIZE, IMG_SIZE)

        for (pixel in intValues) {
            val r = ((pixel shr 16) and 0xFF) / 255.0f
            val g = ((pixel shr 8) and 0xFF) / 255.0f
            val b = (pixel and 0xFF) / 255.0f
            inputBuffer.putFloat(r)
            inputBuffer.putFloat(g)
            inputBuffer.putFloat(b)
        }

        inputBuffer.rewind()

        val output = Array(1) { FloatArray(labels.size) }
        interpreter.run(inputBuffer, output)
        interpreter.close()

        val scores = output[0]
        val maxIndex = scores.indices.maxByOrNull { scores[it] } ?: 0
        val confidenceVal = (scores[maxIndex] * 100).toInt()
        val label = labels[maxIndex]

        argbBitmap.recycle()
        resizedBitmap.recycle()

        if (confidenceVal < 50) {
            Pair(label, "Low confidence: $confidenceVal%")
        } else {
            Pair(label, "Confidence: $confidenceVal%")
        }

    } catch (e: Exception) {
        Pair("Error", e.message ?: "Unknown error")
    }
}

private fun uriToBitmap(context: Context, uri: Uri): Bitmap? {
    return try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val source = ImageDecoder.createSource(context.contentResolver, uri)
            ImageDecoder.decodeBitmap(source) { decoder, _, _ ->
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            }
        } else {
            @Suppress("DEPRECATION")
            MediaStore.Images.Media.getBitmap(context.contentResolver, uri)
        }
    } catch (e: Exception) {
        null
    }
}