import dotenv from 'dotenv';
import path from 'path';
// Load .env explicitly for this script
dotenv.config({ path: path.join(__dirname, '../.env') });

import huggingFaceService from '../services/huggingFaceService';
import ttsService from '../services/ttsService';
import logger from '../utils/logger';

async function testServices() {
    console.log('--- Starting Service Tests ---');
    console.log('Environment Variables Status:');
    console.log(`HUGGINGFACE_API_TOKEN: ${process.env.HUGGINGFACE_API_TOKEN ? 'PRESENT' : 'MISSING'}`);
    console.log(`GHAYMAH_API_URL: ${process.env.GHAYMAH_API_URL || 'DEFAULT'}`);
    console.log(`GHAYMAH_API_KEY: ${process.env.GHAYMAH_API_KEY ? 'PRESENT' : 'MISSING'}`);

    // 1. Test Hugging Face
    console.log('\n[1] Testing Hugging Face Sentence Correction...');
    try {
        const hfResult = await huggingFaceService.correctSentence('مرحبا كيف حالك');
        console.log(`HF Success! Result: "${hfResult}"`);
    } catch (err: any) {
        console.error(`HF Failed: ${err.message}`);
    }

    // 2. Test Ghaymah TTS
    console.log('\n[2] Testing Ghaymah TTS...');
    try {
        const ttsResult = await ttsService.textToSpeech('مرحبا');
        if (ttsResult.audioContent) {
            console.log(`TTS Success! Audio content length: ${ttsResult.audioContent.length}`);
        } else {
            console.log('TTS returned null audio content (likely mock fallback worked but main failed)');
        }
    } catch (err: any) {
        console.error(`TTS Failed: ${err.message}`);
    }

    // [3] Testing Gemini Sentence Correction
    console.log('\n[3] Testing Gemini Sentence Correction...');
    try {
        const geminiService = (await import('../services/geminiService')).default;
        const result = await geminiService.correctSentence('مرحبا كيف حالك');
        console.log('Gemini Success! Result:', result);
    } catch (error: any) {
        console.error('Gemini Failed:', error.message);
    }

    // [4] Testing Hallucination Prevention (Short Input)
    console.log('\n[4] Testing Hallucination Prevention (Short Input)...');
    try {
        const sentenceService = (await import('../services/sentenceService')).default;
        const shortInput = 'غ';
        const result = await sentenceService.processSentence(shortInput);
        console.log(`Input: "${shortInput}" -> Result: "${result}"`);
        if (result === shortInput) {
            console.log('✅ Hallucination Prevention Success! (Skipped correctly)');
        } else {
            console.log('❌ Hallucination Prevention Failed! (Still transformed)');
        }
    } catch (error: any) {
        console.error('Hallucination Test Failed:', error.message);
    }

    console.log('\n--- Service Tests Completed ---');
}

testServices().catch(err => {
    console.error('Test script crashed:', err);
    process.exit(1);
});
