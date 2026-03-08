package com.example.bridgespeak

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController

private val NavyDark = Color(0xFF001A3D)
private val NavyMid = Color(0xFF003366)
private val PageBg = Color(0xFFF0F4FA)
private val CardBg = Color(0xFFFFFFFF)
private val BodyText = Color(0xFF2D3748)
private val SubText = Color(0xFF4A5568)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AboutScreen(navController: NavController) {
    var expandedSection by remember { mutableStateOf<String?>(null) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        "Help and About",
                        color = Color.White,
                        fontWeight = FontWeight.Bold
                    )
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = NavyDark)
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .padding(paddingValues)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .background(PageBg)
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {

            // App Info Card
            Card(
                colors = CardDefaults.cardColors(containerColor = NavyDark),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        "BridgeSpeak",
                        color = Color.White,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        "Version 1.0.0",
                        color = Color.White.copy(alpha = 0.75f),
                        fontSize = 13.sp
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        "Breaking barriers through AI-powered sign language translation",
                        color = Color.White,
                        fontSize = 14.sp,
                        lineHeight = 20.sp
                    )
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            Text(
                "How to Use BridgeSpeak",
                fontSize = 17.sp,
                fontWeight = FontWeight.Bold,
                color = NavyDark,
                modifier = Modifier.align(Alignment.Start)
            )

            Spacer(modifier = Modifier.height(10.dp))

            ExpandableSection(
                title = "Getting Started",
                content = {
                    Text(
                        "1. Create an account or log in\n" +
                                "2. Navigate to the home screen\n" +
                                "3. Choose Image translation\n" +
                                "4. Upload or capture sign language content",
                        color = BodyText,
                        fontSize = 14.sp,
                        lineHeight = 22.sp
                    )
                },
                isExpanded = expandedSection == "Getting Started",
                onClick = { expandedSection = toggle(expandedSection, "Getting Started") }
            )

            ExpandableSection(
                title = "Image Translation",
                content = {
                    Text(
                        "Upload or capture a photo of someone performing sign language. " +
                                "Our AI will analyze the hand gestures and translate them into text. " +
                                "You can also use text-to-speech to hear the translation.",
                        color = BodyText,
                        fontSize = 14.sp,
                        lineHeight = 22.sp
                    )
                },
                isExpanded = expandedSection == "Image Translation",
                onClick = { expandedSection = toggle(expandedSection, "Image Translation") }
            )

            ExpandableSection(
                title = "Video Translation",
                content = {
                    Text(
                        "Record or upload a video of sign language sentences. " +
                                "The AI will process the entire sequence and provide a complete translation " +
                                "with the option to play audio.",
                        color = BodyText,
                        fontSize = 14.sp,
                        lineHeight = 22.sp
                    )
                },
                isExpanded = expandedSection == "Video Translation",
                onClick = { expandedSection = toggle(expandedSection, "Video Translation") }
            )

            ExpandableSection(
                title = "Learning Features",
                content = {
                    Text(
                        "Access our educational section to learn sign language alphabet (A-Z), " +
                                "numbers (0-9), and common words. Each sign includes a demonstration.",
                        color = BodyText,
                        fontSize = 14.sp,
                        lineHeight = 22.sp
                    )
                },
                isExpanded = expandedSection == "Learning Features",
                onClick = { expandedSection = toggle(expandedSection, "Learning Features") }
            )

            Spacer(modifier = Modifier.height(20.dp))

            // Development Team
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = CardBg),
                shape = RoundedCornerShape(16.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        "Development Team",
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = NavyDark
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        "Built with dedication by the BridgeSpeak Team",
                        color = BodyText,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Medium
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        "Our mission is to break down communication barriers and create a more " +
                                "inclusive world through AI technology.",
                        color = SubText,
                        fontSize = 14.sp,
                        lineHeight = 20.sp
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Contact & Feedback
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = CardBg),
                shape = RoundedCornerShape(16.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        "Contact & Feedback",
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = NavyDark
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    OutlinedTextField(
                        value = "",
                        onValueChange = {},
                        placeholder = { Text("Your name", color = SubText) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = "",
                        onValueChange = {},
                        placeholder = { Text("your.email@example.com", color = SubText) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = "",
                        onValueChange = {},
                        placeholder = { Text("Share your feedback or ask a question...", color = SubText) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(120.dp),
                        shape = RoundedCornerShape(10.dp)
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Button(
                        onClick = { },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = NavyMid,
                            contentColor = Color.White
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text(
                            "Send Feedback",
                            color = Color.White,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 15.sp
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
        }
    }
}

@Composable
fun ExpandableSection(
    title: String,
    content: @Composable () -> Unit,
    isExpanded: Boolean,
    onClick: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = CardBg),
        shape = RoundedCornerShape(12.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp)
    ) {
        Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    title,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                    color = NavyDark
                )
                IconButton(onClick = onClick) {
                    Icon(
                        imageVector = if (isExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                        contentDescription = null,
                        tint = NavyMid
                    )
                }
            }
            if (isExpanded) {
                Spacer(modifier = Modifier.height(4.dp))
                content()
                Spacer(modifier = Modifier.height(12.dp))
            }
        }
    }
}

private fun toggle(current: String?, selected: String): String? {
    return if (current == selected) null else selected
}