import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import {
  View, Text as NativeText, TextInput, StyleSheet, Pressable, Animated, ScrollView, Image,
  Platform, StatusBar, Alert, Linking
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { analyseLabelText } from './src/core/labelEngine';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black } from '@expo-google-fonts/inter';

// iOS uses native San Francisco; Android uses bundled Inter, a close SF-style alternative.
// The web build retains Montserrat.
function Text({ style, ...props }) {
  const flatStyle = StyleSheet.flatten(style) || {};
  const weight = String(flatStyle.fontWeight || '400');
  const interFont = ({ '100': 'Inter_400Regular', '200': 'Inter_400Regular', '300': 'Inter_400Regular', '400': 'Inter_400Regular', normal: 'Inter_400Regular', '500': 'Inter_500Medium', '600': 'Inter_600SemiBold', '700': 'Inter_700Bold', bold: 'Inter_700Bold', '800': 'Inter_800ExtraBold', '900': 'Inter_900Black' })[weight] || 'Inter_400Regular';
  const fontFamily = Platform.OS === 'ios' ? 'System' : Platform.OS === 'web' ? 'Montserrat, sans-serif' : interFont;
  return <NativeText {...props} style={[{ fontFamily }, style]} />;
}

const ORANGE = '#FF7518';
const MUTED = '#96949a';
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://zgdltiejwlgbdajgscon.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_7jJKGM01d1i0_rBDi_BtrQ_cnMxIuQP';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
const ANDROID_DOWNLOAD_URL = 'https://github.com/Azzurone/FOODiT/releases/latest/download/FOODDiT.apk';
const tabs = [
  { key: 'Home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'Scan', label: 'Scan', icon: 'scan-outline', activeIcon: 'scan' },
  { key: 'Explore', label: 'Explore', icon: 'compass-outline', activeIcon: 'compass' },
  { key: 'Nearby', label: 'Nearby', icon: 'location-outline', activeIcon: 'location' },
  { key: 'Pantry', label: 'Pantry', icon: 'file-tray-stacked-outline', activeIcon: 'file-tray-stacked' },
];

function Brand() {
  return (
    <View accessibilityLabel="FOODDiT" accessibilityRole="image" style={styles.brandLockup}>
      <Image source={require('./assets/fooddit-mark.png')} style={styles.brandMark} resizeMode="contain" />
      <Text style={styles.brand}>FOOD<Text style={styles.brandOrange}>DiT</Text></Text>
    </View>
  );
}

function Eyebrow({ children, dot = false }) {
  return <View style={styles.eyebrowRow}>{dot && <View style={styles.eyebrowDot} />}<Text style={styles.eyebrow}>{children}</Text></View>;
}


function AnimatedPressable({ children, style, containerStyle, onPress, onPressIn, onPressOut, ...props }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (value) => Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 32, bounciness: 4 }).start();
  return (
    <Animated.View style={[containerStyle, { transform: [{ scale }] }]}>
      <Pressable {...props} onPress={onPress} onPressIn={(event) => { animateTo(0.965); onPressIn?.(event); }} onPressOut={(event) => { animateTo(1); onPressOut?.(event); }} style={style}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

function PrimaryButton({ title, icon, onPress }) {
  return (
    <AnimatedPressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
      <Ionicons name={icon} size={17} color="#190e09" />
      <Text style={styles.primaryButtonText}>{title}</Text>
    </AnimatedPressable>
  );
}

function HomeScreen({ onScan, onInsight }) {
  const insights = [
    { icon: 'flask-outline', title: 'Ingredients', detail: 'Understand what is listed.', body: 'Understand the role of each listed ingredient, distinguish common functions from evidence-backed claims, and flag information that cannot be verified from the label.' },
    { icon: 'chart-box-outline', title: 'Nutrition', detail: 'Read the nutrition panel.', body: 'Review the nutrition values printed on the package, their serving basis, and the nutrients that are actually declared.' },
    { icon: 'shield-check-outline', title: 'Allergens', detail: 'Find declared warnings.', body: 'Identify allergens declared on the package and highlight precautionary statements such as may contain. Always check the physical package before eating.' },
    { icon: 'clock-outline', title: 'Storage & dates', detail: 'Check package guidance.', body: 'Extract storage instructions and date information printed on the package.' },
  ];
  return (
    <ScrollView contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
      <View style={styles.homeIntro}>
        <View style={styles.homeEyebrow}><View style={styles.eyebrowDot} /><Text style={styles.eyebrow}>FOOD LABEL INTELLIGENCE</Text></View>
        <Text style={styles.homeHeadline}>Know what’s{ '\n' }<Text style={styles.orange}>inside.</Text></Text>
        <Text style={styles.homeSubline}>Every ingredient has a story. Know yours.</Text>
      </View>
      <AnimatedPressable onPress={onScan} accessibilityRole="button" style={({ pressed }) => [styles.homeScanCard, pressed && styles.pressed]}>
        <View style={styles.homeScanTop}><Text style={styles.homeScanEyebrow}>START WITH THE LABEL</Text><View style={styles.homeScanIcon}><Ionicons name="scan-outline" size={27} color="#fff" /></View></View>
        <Text style={styles.homeScanTitle}>Look closer.{ '\n' }Know better.</Text>
        <View style={styles.homeScanBottom}><Text style={styles.homeScanAction}>Scan a food label</Text><View style={styles.homeScanArrow}><Ionicons name="arrow-up-right" size={20} color="#fff" /></View></View>
      </AnimatedPressable>
      {Platform.OS === 'web' && (
        <View style={{ marginTop: 18, padding: 18, borderRadius: 22, backgroundColor: '#171619', borderWidth: 1, borderColor: '#302d32' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 9 }}>
            <Ionicons name="phone-portrait-outline" size={17} color={ORANGE} />
            <Text style={{ marginLeft: 8, color: ORANGE, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 }}>THE FULL ANDROID EXPERIENCE</Text>
          </View>
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800', marginBottom: 5 }}>Get FOODDiT for Android.</Text>
          <Text style={{ color: '#aaa6ad', fontSize: 12, lineHeight: 18, marginBottom: 15 }}>Install the app for native camera access and device features.</Text>
          <AnimatedPressable onPress={() => Linking.openURL(ANDROID_DOWNLOAD_URL)} accessibilityRole="link" style={({ pressed }) => [{ minHeight: 48, borderRadius: 14, backgroundColor: ORANGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.82 : 1 }]}>
            <Ionicons name="download-outline" size={18} color="#190e09" />
            <Text style={{ color: '#190e09', fontSize: 13, fontWeight: '900', marginLeft: 8 }}>Download Android APK</Text>
          </AnimatedPressable>
        </View>
      )}
      <View style={styles.homeSectionHead}><View><Text style={styles.homeSectionKicker}>WHAT YOU CAN DISCOVER</Text><Text style={styles.homeSectionTitle}>The full picture.</Text></View><Ionicons name="sparkles-outline" size={21} color={ORANGE} /></View>
      <View style={styles.homeFeatureGrid}>
        {insights.map((item) => (
          <AnimatedPressable key={item.title} onPress={() => onInsight(item)} accessibilityRole="button" containerStyle={{ width: '48.3%' }} style={({ pressed }) => [styles.homeFeatureCard, { width: '100%' }, pressed && styles.pressed]}>
            <View style={styles.homeFeatureCardTop}>
              <View style={styles.homeFeatureIcon}><MaterialCommunityIcons name={item.icon} size={21} color={ORANGE} /></View>
              <Ionicons name="arrow-up-right" size={17} color="#77747c" />
            </View>
            <Text style={styles.homeFeatureTitle}>{item.title}</Text>
            <Text style={styles.homeFeatureDetail}>{item.detail}</Text>
          </AnimatedPressable>
        ))}
      </View>
      <View style={styles.homeTrust}><Ionicons name="shield-checkmark-outline" size={19} color={ORANGE} /><View style={{ flex: 1 }}><Text style={styles.homeTrustTitle}>Clarity over guesswork.</Text><Text style={styles.homeTrustText}>Unreadable details stay unknown. Marketing claims are not treated as facts.</Text></View></View>
      <Text style={styles.homeFooter}>BUILT FOR REAL-WORLD FOOD LABELS</Text>
    </ScrollView>
  );
}

function InsightScreen({ item, onBack, onScan }) {
  const details = { [item.title]: item.body || 'FOODDiT will show what can be read from the supplied label and clearly mark anything that cannot be confirmed.' };
  return <ScrollView contentContainerStyle={styles.content}>
    <AnimatedPressable onPress={onBack} style={styles.backButton}><Ionicons name="arrow-back" size={17} color={ORANGE} /><Text style={styles.backText}>Back</Text></AnimatedPressable>
    <View style={styles.detailIcon}><MaterialCommunityIcons name={item.icon} size={26} color={ORANGE} /></View>
    <Eyebrow>FOODDiT INSIGHT</Eyebrow>
    <Text style={styles.heroTitle}>{item.title}</Text>
    <Text style={styles.detailBody}>{details[item.title]}</Text>
    <PrimaryButton title="Scan a food label" icon="scan-outline" onPress={onScan} />
  </ScrollView>;
}

function ScanScreen({ image, onChoose, onPhoto, onPhotoError, onRemove, onManualText, cameraError, analysisMessage, onAnalyse, onSave, isAnalysing, analysisResult, stage, setStage }) {
  const cameraRef = useRef(null);
  const [manualText, setManualText] = useState('');
  const [pantryName, setPantryName] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [flashMessage, setFlashMessage] = useState('');

  async function enableCamera() {
    if (permissionBusy) return;
    setPermissionBusy(true);
    onPhotoError('');
    try {
      const result = await requestPermission();
      if (!result?.granted) onPhotoError('Camera permission was not granted. Check your browser or Android app permissions and try again.');
    } catch (error) {
      onPhotoError(error?.message || 'Could not request camera permission. Open this app in Chrome or the installed FOODDiT app and allow camera access.');
    } finally {
      setPermissionBusy(false);
    }
  }

  function toggleFlash() {
    if (Platform.OS === 'web') {
      setFlashMessage('Flash control is not supported by the browser camera. Use the installed Android app on a device with a torch.');
      return;
    }
    if (!cameraReady) {
      setFlashMessage('Wait until the camera preview is ready before changing the flash.');
      return;
    }
    setFlashMessage('');
    setFlashEnabled(value => !value);
  }

  async function capturePhoto() {
    if (!cameraRef.current) return;
    if (!cameraReady) {
      onPhotoError('Camera is still starting. Wait a moment and try again.');
      return;
    }
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.88, base64: true });
      if (photo?.uri) onPhoto({ uri: photo.uri, base64: photo.base64, mimeType: 'image/jpeg' });
      else onPhotoError('The camera did not return a photo. Please try again.');
    } catch (error) {
      onPhotoError(error?.message || 'Could not capture the photo. Check camera permission and try again.');
    }
  }

  if (stage === 'analysis' && image) {
    return (
      <View style={styles.referenceScreen}>
        <View style={styles.referenceTop}>
          <AnimatedPressable onPress={() => setStage('scan')} style={styles.referenceRound}><Ionicons name="chevron-back" size={22} color="#fff" /></AnimatedPressable>
          <Text style={styles.referenceHeader}>Food Analysis</Text>
          <AnimatedPressable onPress={onRemove} style={styles.referenceRound}><Ionicons name="settings-outline" size={19} color="#fff" /></AnimatedPressable>
        </View>
        <View style={styles.analysisImageWrap}>
          <Image source={{ uri: image }} style={styles.analysisHeroImage} resizeMode="contain" />
          <View style={[styles.floatTag, { top: '25%', left: '8%' }]}><Text style={styles.floatTagText}>INGREDIENTS</Text></View>
          <View style={[styles.floatTag, { top: '48%', right: '7%' }]}><Text style={styles.floatTagText}>LABEL CHECK</Text></View>
          <View style={[styles.floatTag, { bottom: '18%', left: '12%' }]}><Text style={styles.floatTagText}>NUTRITION</Text></View>
        </View>
        <AnimatedPressable onPress={() => setStage('results')} style={styles.analysisBottomCard}>
          <Image source={{ uri: image }} style={styles.analysisThumb} />
          <View style={{ flex: 1 }}>
            <Text style={styles.analysisBottomTitle}>{analysisResult?.productName || 'Food label'}</Text>
            <Text style={styles.analysisBottomMeta}>Analysis ready · View extracted details</Text>
          </View>
          <View style={styles.analysisArrow}><Ionicons name="arrow-forward" size={21} color="#111" /></View>
        </AnimatedPressable>
      </View>
    );
  }

  if (stage === 'manual') {
    return <ScrollView style={{ flex: 1, backgroundColor: '#09090a' }} contentContainerStyle={{ padding: 22, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <AnimatedPressable onPress={() => setStage('scan')} style={styles.backButton}><Ionicons name="arrow-back" size={17} color={ORANGE}/><Text style={styles.backText}>Back to scanner</Text></AnimatedPressable>
      <Eyebrow dot>FOODDiT CORE · TEXT ANALYSIS</Eyebrow>
      <Text style={styles.heroTitle}>Read the{'\n'}<Text style={styles.orange}>label text.</Text></Text>
      <Text style={styles.detailBody}>Paste or type the text printed on the package. FOODDiT Core analyses the label locally, then checks ingredient references online and saves available records to FOODDiT's shared ingredient library for future scans.</Text>
      <TextInput value={manualText} onChangeText={setManualText} multiline textAlignVertical="top" placeholder={'Product name\nIngredients: ...\nNutrition information: ...'} placeholderTextColor="#77747c" style={{ minHeight: 240, padding: 16, borderRadius: 17, borderWidth: 1, borderColor: '#38353a', backgroundColor: '#171719', color: '#fff', fontSize: 13, lineHeight: 20 }} />
      {analysisMessage ? <Text style={styles.cameraError}>{analysisMessage}</Text> : null}
      <View style={{ marginTop: 16 }}><PrimaryButton title="Analyse label text" icon="sparkles-outline" onPress={() => onManualText(manualText)} /></View>
      <Text style={{ color: '#858188', fontSize: 10, lineHeight: 16, marginTop: 13 }}>No photo or text is uploaded by this offline analysis path. Results depend on the accuracy and completeness of the supplied text.</Text>
    </ScrollView>;
  }

  if (stage === 'results' && analysisResult) {
    const nutrition = Array.isArray(analysisResult.nutrition) ? analysisResult.nutrition : [];
    const ingredients = Array.isArray(analysisResult.ingredients) ? analysisResult.ingredients : [];
    const allergens = Array.isArray(analysisResult.allergens) ? analysisResult.allergens : [];
    const warnings = Array.isArray(analysisResult.precautionaryStatements) ? analysisResult.precautionaryStatements : [];
    const missing = Array.isArray(analysisResult.unclearOrMissing) ? analysisResult.unclearOrMissing : [];
    const parseAmount = value => {
      const match = String(value || '').replace(/,/g, '').match(/-?[0-9]+(?:[.][0-9]+)?/);
      return match ? Number(match[0]) : null;
    };
    const nutrientNumber = item => parseAmount(item.value);
    const nutrient = pattern => nutrition.find(item => pattern.test(String(item.nutrient || '').toLowerCase()));
    const sugar = nutrient(/total sugars|sugars|sugar/);
    const addedSugar = nutrient(/added sugars/);
    const fibre = nutrient(/dietary fibre|dietary fiber|fibre|fiber/);
    const protein = nutrient(/protein/);
    const sodium = nutrient(/sodium/);
    const energy = nutrient(/energy|calories/);
    const hasSugarIngredient = ingredients.some(item => /(^|[^a-z])(sugar|glucose|fructose|syrup)([^a-z]|$)/i.test(String(item.name || '')));
    const observations = [];
    if (ingredients.length) observations.push({ kind:'positive', title:'Ingredient list detected', detail: ingredients.length + ' ingredient entr' + (ingredients.length === 1 ? 'y' : 'ies') + ' were extracted. Check the original pack for OCR omissions.' });
    if (fibre && nutrientNumber(fibre) > 0) observations.push({ kind:'positive', title:'Fibre is declared', detail: fibre.value + (fibre.basis ? ' · ' + fibre.basis : '') + '. This is a label observation, not a product rating.' });
    if (protein && nutrientNumber(protein) > 0) observations.push({ kind:'positive', title:'Protein is declared', detail: protein.value + (protein.basis ? ' · ' + protein.basis : '') + '. Whether that is a meaningful amount depends on the serving and context.' });
    if (analysisResult.storageInstructions) observations.push({ kind:'positive', title:'Storage guidance found', detail:'The package appears to include storage instructions.' });
    const considerations = [];
    if (hasSugarIngredient) considerations.push({ title:'Sugar-containing ingredient listed', detail:'Sugar, glucose, fructose or syrup appears in the extracted ingredient list. Ingredient order and quantity matter; this alone does not quantify added sugar.' });
    if (addedSugar) considerations.push({ title:'Added sugars declared', detail: addedSugar.value + (addedSugar.basis ? ' · ' + addedSugar.basis : '') + '. Interpret this using the stated serving basis.' });
    if (allergens.length) considerations.push({ title:'Allergen matches found', detail: allergens.join(', ') + '. Verify the exact allergen statement on the physical package.' });
    if (warnings.length) considerations.push({ title:'Precautionary warning found', detail: warnings.join(' · ') });
    if (missing.length) considerations.push({ title:'Some information needs checking', detail: missing.slice(0,3).join(' · ') });
    if (!considerations.length) considerations.push({ title:'No major flag could be established', detail:'This does not mean the product has no drawbacks. The available extraction may be incomplete.' });
    const macroItems = [protein, nutrient(/carbohydrate|carbs/), nutrient(/total fat|fat/)].filter(Boolean);
    const macroNumbers = macroItems.map(nutrientNumber);
    const macroCanCompare = macroItems.length === 3 && macroNumbers.every(n => n !== null && n >= 0) &&
      macroItems.every(item => /g/i.test(String(item.value || ''))) &&
      macroItems.every(item => String(item.basis || '').toLowerCase() === String(macroItems[0].basis || '').toLowerCase());
    const macroTotal = macroCanCompare ? macroNumbers.reduce((sum,n)=>sum+n,0) : 0;
    const sections = [
      { title: 'Ingredient intelligence', icon: 'flask-outline', count: ingredients.length, empty: 'No ingredients section was identified. This is missing information, not proof that the product has no ingredients.', content: ingredients.map((x, i) => <View key={i} style={styles.intelRow}><View style={styles.intelBullet}/><View style={{flex:1}}><Text style={styles.intelTitle}>{x.name || 'Unclear ingredient'}</Text><Text style={styles.intelBody}>{x.purpose || 'FOODDiT has not identified a verified function for this ingredient yet.'}</Text>{x.evidenceNote ? <Text style={styles.intelMeta}>{x.evidenceNote}</Text> : null}{x.category || x.commonNames || x.sourceRole || x.origin || x.processingMethod || x.regulatoryContext || x.knownConsiderations ? <View style={{marginTop:8,padding:10,borderRadius:11,backgroundColor:'#211f22',borderWidth:1,borderColor:'#39353b'}}><Text style={[styles.intelTitle,{color:ORANGE}]}>INGREDIENT PROFILE</Text>{x.category ? <Text style={styles.intelBody}>Category: {x.category}</Text> : null}{x.commonNames ? <Text style={styles.intelBody}>Also known as: {Array.isArray(x.commonNames) ? x.commonNames.join(', ') : x.commonNames}</Text> : null}{x.sourceRole ? <Text style={styles.intelBody}>Why it may be used: {x.sourceRole}</Text> : null}{x.origin ? <Text style={styles.intelBody}>Origin/source: {x.origin}</Text> : null}{x.processingMethod ? <Text style={styles.intelBody}>Processing: {x.processingMethod}</Text> : null}{x.regulatoryContext ? <Text style={styles.intelBody}>Regulatory context: {x.regulatoryContext}</Text> : null}{x.knownConsiderations ? <Text style={styles.intelBody}>Considerations: {x.knownConsiderations}</Text> : null}{x.detailConfidence ? <Text style={styles.intelMeta}>Detail confidence: {x.detailConfidence}</Text> : null}</View> : null}{x.onlineResearch ? <View style={{marginTop:10,padding:11,borderRadius:12,backgroundColor:'#242226',borderWidth:1,borderColor:'#45404a'}}><Text style={[styles.intelTitle,{color:ORANGE}]}>FOODDiT INGREDIENT LIBRARY</Text>{x.onlineResearch.status === 'matched' ? <><Text style={styles.intelBody}>Chemical identity: {x.onlineResearch.chemicalIdentity?.molecularFormula || 'Not listed'}{x.onlineResearch.chemicalIdentity?.molecularWeight ? ' · Molecular weight ' + x.onlineResearch.chemicalIdentity?.molecularWeight : ''}</Text>{x.onlineResearch.chemicalIdentity?.iupacName ? <Text style={styles.intelMeta}>Chemical name: {x.onlineResearch.chemicalIdentity?.iupacName}</Text> : null}{x.onlineResearch.taxonomy?.label ? <Text style={styles.intelBody}>Food taxonomy match: {x.onlineResearch.taxonomy.label}</Text> : null}{x.onlineResearch.taxonomy?.description ? <Text style={styles.intelBody}>{x.onlineResearch.taxonomy.description}</Text> : null}{x.onlineResearch.description ? <Text style={styles.intelBody}>{x.onlineResearch.description}</Text> : null}{x.onlineResearch.foodComposition ? <View style={{marginTop:9,padding:9,borderRadius:10,backgroundColor:'#19181b'}}><Text style={[styles.intelTitle,{color:ORANGE}]}>USDA FOOD COMPOSITION MATCH</Text><Text style={styles.intelBody}>{x.onlineResearch.foodComposition.description} · {x.onlineResearch.foodComposition.dataType || 'Food record'}</Text>{(x.onlineResearch.foodComposition.nutrients || []).slice(0,12).map((n,j)=><Text key={j} style={styles.intelMeta}>{n.name}: {n.amount ?? 'Not reported'} {n.unit || ''}</Text>)}<Text style={styles.intelMeta}>Reference food data only. It is not the amount in this packaged product.</Text></View> : null}<Text style={styles.intelMeta}>{x.onlineResearch.limitation || 'Reference data is informational and does not establish the amount in this product or certify safety.'}{Array.isArray(x.onlineResearch.sources) && x.onlineResearch.sources.length ? <Text style={styles.intelMeta}>Reference records: {x.onlineResearch.sources.map(source => source.name).join(' · ')}</Text> : null}</Text><Text style={styles.intelMeta}>{x.onlineResearch.persisted ? 'Saved to FOODDiT’s shared ingredient library for reuse in future scans.' : 'Reference found, but FOODDiT could not confirm that it was saved to the shared library.'}</Text></> : <Text style={styles.intelBody}>{x.onlineResearch.note || 'No structured ingredient match available.'}</Text>}{Array.isArray(x.onlineResearch.regulatoryReferences) && x.onlineResearch.regulatoryReferences.length ? <View style={{marginTop:10,paddingTop:9,borderTopWidth:1,borderTopColor:'#403b42'}}><Text style={[styles.intelTitle,{color:ORANGE}]}>SCIENTIFIC & REGULATORY REFERENCE PORTALS</Text>{x.onlineResearch.regulatoryReferences.map((ref,j)=><Pressable key={j} onPress={()=>Linking.openURL(ref.url)} style={{paddingVertical:7}}><Text style={styles.intelBody}>{ref.name} ↗</Text><Text style={styles.intelMeta}>{ref.coverage}</Text><Text style={styles.intelMeta}>{ref.limitation}</Text></Pressable>)}</View> : null}</View> : null}</View></View>) },
      { title: 'Allergen check', icon: 'shield-checkmark-outline', count: allergens.length, empty: 'No allergen match found in the supplied text. This is not proof of absence; OCR and incomplete labels can miss warnings.', content: allergens.map((x,i)=><View key={i} style={styles.intelTag}><Ionicons name="alert-circle-outline" size={15} color={ORANGE}/><Text style={styles.intelTagText}>{x}</Text></View>) },
      { title: 'Precautionary statements', icon: 'alert-circle-outline', count: warnings.length, empty: 'No precautionary statement was identified in the extracted text.', content: warnings.map((x,i)=><Text key={i} style={styles.intelBody}>• {x}</Text>) },
      { title: 'Storage & dates', icon: 'calendar-outline', count: (analysisResult.dateInformation || []).length, empty: 'No date information identified.', content: <><Text style={styles.intelBody}>{analysisResult.storageInstructions || 'No clear storage instruction extracted.'}</Text>{(analysisResult.dateInformation || []).map((x,i)=><Text key={i} style={styles.intelBody}>• {x}</Text>)}</> },
      { title: 'Needs checking', icon: 'search-outline', count: missing.length, empty: 'No missing sections were flagged. Extraction can still contain errors.', content: missing.map((x,i)=><Text key={i} style={styles.intelBody}>• {x}</Text>) }
    ];
    return (
      <ScrollView style={styles.resultsScreen} contentContainerStyle={styles.resultsContent} showsVerticalScrollIndicator={false}>
        <View style={styles.resultsPhotoWrap}>
          {image ? <Image source={{ uri: image }} style={styles.resultsPhoto} resizeMode="cover" /> : <View style={[styles.resultsPhoto, { alignItems:'center', justifyContent:'center' }]}><Ionicons name="document-text-outline" size={54} color={ORANGE}/><Text style={{color:'#aaa',marginTop:10,fontSize:11}}>Offline text analysis</Text></View>}
          <AnimatedPressable onPress={() => setStage(image ? 'analysis' : 'manual')} style={styles.resultsBack}><Ionicons name="chevron-back" size={22} color="#fff" /></AnimatedPressable>
        </View>
        <View style={styles.resultsSheet}>
          <View style={styles.resultChips}><Text style={styles.resultChip}>LABEL REPORT</Text><Text style={styles.resultChip}>{analysisResult.extractionConfidence ? String(analysisResult.extractionConfidence).toUpperCase()+' CONFIDENCE' : 'EXTRACTION'}</Text></View>
          <Text style={styles.resultsTitle}>{analysisResult.productName || 'Food label analysis'}</Text>
          <Text style={styles.resultsSubtitle}>{analysisResult.summary || 'Extracted information from the supplied label.'}</Text>

          {analysisResult.productAssessment ? <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="shield-checkmark-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>FOODDiT product assessment</Text><Text style={styles.intelCardSub}>Evidence-aware interpretation · not a regulatory certification</Text></View></View>
            <Text style={styles.intelTitle}>{analysisResult.productAssessment.verdict || 'Assessment incomplete'}</Text>
            <Text style={styles.intelBody}>{analysisResult.productAssessment.foodditReview || 'There is not enough verified information to produce a product review.'}</Text>
            <View style={{marginTop:12,padding:12,borderRadius:12,backgroundColor:'#211f22',borderWidth:1,borderColor:'#39353b'}}>
              <Text style={[styles.intelTitle,{color:ORANGE}]}>FOODDiT SAFE · {String(analysisResult.productAssessment.safetyStatus || 'insufficient_information').replace(/_/g,' ').toUpperCase()}</Text>
              <Text style={styles.intelBody}>{analysisResult.productAssessment.safetyReason || 'The available label information is insufficient for a safety conclusion.'}</Text>
              <Text style={styles.intelMeta}>Assessment confidence: {analysisResult.productAssessment.confidence || 'low'}</Text>
            </View>
            {analysisResult.productAssessment.fieldReview ? <><Text style={[styles.reportHeading,{marginTop:15}]}>FIELD REVIEW · DESK-BASED</Text><Text style={styles.intelBody}>{analysisResult.productAssessment.fieldReview}</Text><Text style={styles.intelMeta}>This is a desk review of the supplied label, not a physical product test.</Text></> : null}
            {(analysisResult.productAssessment.positives || []).map((x,i)=><View key={'pa'+i} style={styles.insightBulletRow}><Ionicons name="checkmark-circle-outline" size={16} color="#8bd5a5"/><Text style={[styles.intelBody,{flex:1,marginTop:0}]}>{x}</Text></View>)}
            {(analysisResult.productAssessment.considerations || []).map((x,i)=><View key={'pc'+i} style={styles.insightBulletRow}><Ionicons name="information-circle-outline" size={16} color={ORANGE}/><Text style={[styles.intelBody,{flex:1,marginTop:0}]}>{x}</Text></View>)}
          </View> : null}

          {Array.isArray(analysisResult.nutrientInsights) && analysisResult.nutrientInsights.length ? <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="pulse-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>What the nutrients do</Text><Text style={styles.intelCardSub}>Body roles, possible benefits and considerations</Text></View></View>
            {analysisResult.nutrientInsights.map((x,i)=>{
              const amount=String(x.amountFromLabel || 'Amount not established');
              const level=String(x.evidenceLevel || 'Not assessed').toUpperCase();
              return <View key={'ni'+i} style={{paddingVertical:12,borderBottomWidth:i===analysisResult.nutrientInsights.length-1?0:1,borderBottomColor:'#343137'}}>
                <View style={styles.nutritionChartTop}><Text style={styles.intelTitle}>{x.nutrient || 'Nutrient'}</Text><Text style={styles.nutritionChartValue}>{amount}</Text></View>
                {x.bodyRole ? <Text style={styles.intelBody}>What it does: {x.bodyRole}</Text> : null}
                {x.potentialBenefits ? <Text style={styles.intelBody}>Potential contribution: {x.potentialBenefits}</Text> : null}
                {x.considerations ? <Text style={styles.intelBody}>Considerations: {x.considerations}</Text> : null}
                <Text style={styles.intelMeta}>Evidence: {level}{x.caveat ? ' · '+x.caveat : ''}</Text>
                {(x.sources || []).map((src,j)=><Text key={'nis'+j} style={styles.intelMeta}>{src.name || 'Source'}{src.url ? ' · '+src.url : ''}</Text>)}
              </View>;
            })}
            <Text style={styles.intelFootnote}>A nutrient's role in the body does not mean this product provides a meaningful amount. Amounts and serving basis come from the label; effects depend on overall diet and context.</Text>
          </View> : null}

          {Array.isArray(analysisResult.ingredientEffects) && analysisResult.ingredientEffects.length ? <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="flask-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>What the ingredients mean</Text><Text style={styles.intelCardSub}>Food function versus possible body effects</Text></View></View>
            {analysisResult.ingredientEffects.map((x,i)=><View key={'ie'+i} style={{paddingVertical:12,borderBottomWidth:i===analysisResult.ingredientEffects.length-1?0:1,borderBottomColor:'#343137'}}>
              <Text style={styles.intelTitle}>{x.ingredient || 'Ingredient'} <Text style={styles.intelMeta}>· {x.amountInProduct || 'Amount not disclosed'}</Text></Text>
              {x.foodFunction ? <Text style={styles.intelBody}>In the product: {x.foodFunction}</Text> : null}
              {x.bodyEffect ? <Text style={styles.intelBody}>In the body: {x.bodyEffect}</Text> : null}
              {x.whatItDoesNotMean ? <Text style={styles.intelBody}>What this does not mean: {x.whatItDoesNotMean}</Text> : null}
              {x.considerations ? <Text style={styles.intelBody}>Considerations: {x.considerations}</Text> : null}
              <Text style={styles.intelMeta}>Evidence: {String(x.evidenceLevel || 'uncertain').toUpperCase()}{x.caveat ? ' · '+x.caveat : ''}</Text>
              {(x.sources || []).map((src,j)=><Text key={'ies'+j} style={styles.intelMeta}>{src.name || 'Source'}{src.url ? ' · '+src.url : ''}</Text>)}
            </View>)}
          </View> : null}

          <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="chatbubbles-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>Customer reviews</Text><Text style={styles.intelCardSub}>Independent public feedback</Text></View></View>
            <Text style={styles.intelBody}>Live retailer and customer-review sources are not connected yet. FOODDiT will not invent ratings, testimonials or review summaries. Product-specific reviews will appear here only when a verifiable source is available.</Text>
          </View>

          <View style={styles.dashboardGrid}>
            {[
              {label:'NUTRIENTS',value:nutrition.length,icon:'stats-chart-outline'},
              {label:'INGREDIENTS',value:ingredients.length,icon:'flask-outline'},
              {label:'ALLERGEN FLAGS',value:allergens.length,icon:'alert-circle-outline'},
              {label:'TO REVIEW',value:missing.length,icon:'search-outline'}
            ].map(item=><View key={item.label} style={styles.dashboardTile}><Ionicons name={item.icon} size={17} color={ORANGE}/><Text style={styles.dashboardValue}>{item.value}</Text><Text style={styles.dashboardLabel}>{item.label}</Text></View>)}
          </View>

          <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="analytics-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>Nutrition dashboard</Text><Text style={styles.intelCardSub}>Declared values extracted from this package</Text></View></View>
            <View style={styles.nutritionHighlights}>
              {[{label:'Energy',item:energy},{label:'Protein',item:protein},{label:'Sugars',item:sugar},{label:'Sodium',item:sodium}].map(x=><View key={x.label} style={styles.nutritionHighlight}><Text style={styles.nutritionHighlightLabel}>{x.label.toUpperCase()}</Text><Text style={styles.nutritionHighlightValue}>{x.item ? x.item.value : '—'}</Text><Text style={styles.nutritionHighlightBasis}>{x.item?.basis || 'Not extracted'}</Text></View>)}
            </View>
            <Text style={styles.chartHeading}>Declared nutrient values</Text>
            {nutrition.length ? nutrition.map((item,index)=>{
              const amount=nutrientNumber(item);
              const comparable=amount !== null && amount >= 0;
              const width=comparable ? Math.max(1,Math.min(100,(amount/(Math.max(...nutrition.map(nutrientNumber).filter(n=>n!==null),1)))*100)) : 0;
              return <View key={item.nutrient || index} style={styles.nutritionChartRow}><View style={styles.nutritionChartTop}><Text style={styles.nutritionChartName}>{item.nutrient || 'Nutrient'}</Text><Text style={styles.nutritionChartValue}>{item.value || 'Value unclear'}</Text></View>{comparable ? <View style={styles.nutritionTrack}><View style={[styles.nutritionFill,{width:width+'%'}]}/></View> : <View style={styles.nutritionUnknown}><Text style={styles.nutritionUnknownText}>Numeric value not confidently read</Text></View>}<Text style={styles.nutritionChartBasis}>{item.basis || 'Serving basis not stated'}</Text></View>;
            }) : <Text style={styles.intelBody}>No recognised nutrition values were extracted.</Text>}
            <Text style={styles.intelFootnote}>Each bar is scaled against the largest extracted number in this report. Different nutrients, units and serving bases are not directly comparable. These bars are visual aids, not nutrient targets or a health score.</Text>
            <View style={styles.chartDivider}/>
            <Text style={styles.chartHeading}>Macronutrient composition</Text>
            {macroCanCompare && macroTotal > 0 ? <><View style={styles.macroStack}>{macroNumbers.map((n,i)=><View key={macroItems[i].nutrient} style={[styles.macroSegment,{flex:n || 0.001,backgroundColor:[ORANGE,'#e9b36a','#8e83c9'][i]}]}/>)}</View><View style={styles.macroLegend}>{macroItems.map((item,i)=><View key={item.nutrient} style={styles.macroLegendItem}><View style={[styles.macroDot,{backgroundColor:[ORANGE,'#e9b36a','#8e83c9'][i]}]}/><Text style={styles.macroLegendText}>{item.nutrient}: {item.value}</Text></View>)}</View></> : <Text style={styles.intelBody}>A macro split chart is withheld because all three values (protein, carbohydrate and total fat) must be present in grams on the same serving basis. No missing value is treated as zero.</Text>}
          </View>

          <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="thumbs-up-outline" size={18} color="#8bd5a5"/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>Label positives</Text><Text style={styles.intelCardSub}>Observations supported by extracted information</Text></View></View>
            {observations.length ? observations.map((x,i)=><View key={i} style={styles.insightBulletRow}><Ionicons name="checkmark-circle-outline" size={18} color="#8bd5a5"/><View style={{flex:1}}><Text style={styles.intelTitle}>{x.title}</Text><Text style={styles.intelBody}>{x.detail}</Text></View></View>) : <Text style={styles.intelBody}>The available label text does not support a clear positive observation. More complete label information may help.</Text>}
          </View>
          <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="alert-circle-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>Things to consider</Text><Text style={styles.intelCardSub}>Potential flags and information gaps, not a verdict</Text></View></View>
            {considerations.map((x,i)=><View key={i} style={styles.insightBulletRow}><Ionicons name="information-circle-outline" size={18} color={ORANGE}/><View style={{flex:1}}><Text style={styles.intelTitle}>{x.title}</Text><Text style={styles.intelBody}>{x.detail}</Text></View></View>)}
          </View>

          <View style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name="book-outline" size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>Nutrition help</Text><Text style={styles.intelCardSub}>What these label terms mean</Text></View></View>
            {[
              ['Energy','Energy is the amount of energy provided by the food. Compare products using the same basis, such as per 100 g or per serving.'],
              ['Protein','Protein contributes amino acids needed for growth and maintenance. The amount per serving matters; a number alone does not establish that a product is high in protein.'],
              ['Carbohydrate and sugars','Total carbohydrate can include sugars and other carbohydrate types. Total sugars and added sugars are different label measures.'],
              ['Fibre','Dietary fibre is a component of food associated with normal digestive function. Declared amounts should be read with the serving size.'],
              ['Fat and sodium','Fat is a broad nutrient category; saturated and trans fat are separate measures. Sodium is not the same unit as salt.']
            ].map(([heading,body])=><View key={heading} style={styles.helpRow}><Text style={styles.intelTitle}>{heading}</Text><Text style={styles.intelBody}>{body}</Text></View>)}
          </View>

          {sections.map(section=><View key={section.title} style={styles.intelCard}>
            <View style={styles.intelCardHead}><View style={styles.intelIcon}><Ionicons name={section.icon} size={18} color={ORANGE}/></View><View style={{flex:1}}><Text style={styles.intelCardTitle}>{section.title}</Text><Text style={styles.intelCardSub}>{section.count} item{section.count===1?'':'s'} identified</Text></View></View>
            {section.count ? section.content : <Text style={styles.intelBody}>{section.empty}</Text>}
          </View>)}
          <View style={styles.intelCard}><Text style={styles.intelCardTitle}>How to read this report</Text><Text style={styles.intelBody}>The report describes information extracted from the supplied label. A positive observation is not an endorsement, and a consideration is not automatically evidence of harm. OCR, serving-size alignment and parser interpretation can be wrong. Check the original package, especially allergen and date statements.</Text><Text style={styles.intelBody}>FOODDiT Core offline analysis is a deterministic text parser, not a trained AI model or external evidence service. It does not certify regulatory compliance or determine whether a product is suitable for an individual.</Text></View>
          <Text style={styles.reportSafety}>{analysisResult.safetyNote || 'Verify extracted details against the original packaging before relying on this report.'}</Text>
          <TextInput value={pantryName} onChangeText={setPantryName} placeholder="Name this pantry item (optional)" placeholderTextColor="#77747c" style={{marginTop:18,marginBottom:10,padding:14,borderRadius:12,borderWidth:1,borderColor:'#39353b',backgroundColor:'#211f22',color:'#fff',fontSize:12}} />
           <AnimatedPressable onPress={() => onSave(pantryName.trim())} style={styles.addMealButton}><Text style={styles.addMealText}>Save to Pantry</Text><Ionicons name="bookmark-outline" size={20} color="#fff" /></AnimatedPressable>
          <AnimatedPressable onPress={() => { setStage('scan'); onRemove(); }} style={[styles.addMealButton,{marginTop:10,backgroundColor:'#29292d'}]}><Text style={styles.addMealText}>Scan another label</Text><Ionicons name="add" size={22} color="#fff" /></AnimatedPressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.cameraScreen}>
      {permission?.granted ? (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" enableTorch={Platform.OS !== 'web' && cameraReady && flashEnabled} onCameraReady={() => { setCameraReady(true); setFlashMessage(''); }} onMountError={(event) => onPhotoError(event?.message || 'Camera could not start. Check browser camera permission.')} />
      ) : (
        <View style={styles.cameraPermission}>
          <Ionicons name="camera-outline" size={42} color={ORANGE} />
          <Text style={styles.cameraPermissionTitle}>Camera access required</Text>
          <Text style={styles.cameraPermissionText}>Allow camera access to scan a food package.</Text>
          <AnimatedPressable onPress={enableCamera} disabled={permissionBusy} style={styles.permissionButton}><Text style={styles.permissionButtonText}>{permissionBusy ? 'Requesting access…' : 'Enable camera'}</Text></AnimatedPressable>
        </View>
      )}
      <View style={styles.cameraShadeTop} />
      <View style={styles.cameraTopBar}>
        <AnimatedPressable onPress={() => setStage('scan')} style={styles.referenceRound}><Ionicons name="chevron-back" size={22} color="#fff" /></AnimatedPressable>
        <Text style={styles.referenceHeader}>Food Analysis</Text>
        <AnimatedPressable onPress={onChoose} style={styles.referenceRound}><Ionicons name="images-outline" size={19} color="#fff" /></AnimatedPressable>
      </View>
      <View pointerEvents="box-none" style={styles.cameraCenter}>
        <View style={styles.scanningPill}><View style={styles.scanningDot} /><Text style={styles.scanningText}>READY TO SCAN</Text></View>
        <View style={styles.scanFrame}>
          <View style={[styles.scanCorner, styles.cornerTL]} /><View style={[styles.scanCorner, styles.cornerTR]} />
          <View style={[styles.scanCorner, styles.cornerBL]} /><View style={[styles.scanCorner, styles.cornerBR]} />
          <View style={styles.scanLine} />
        </View>
        <Text style={styles.scanInstruction}>Fit the ingredients or nutrition label inside the frame</Text>
        <AnimatedPressable onPress={() => setStage('manual')} style={{ marginTop: 15, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, backgroundColor: 'rgba(20,20,22,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>ENTER LABEL TEXT INSTEAD</Text></AnimatedPressable>
      </View>
      <View style={styles.cameraBottom}>
        <AnimatedPressable onPress={onChoose} style={styles.cameraSideControl}><Ionicons name="images-outline" size={23} color="#fff" /><Text style={styles.cameraControlLabel}>Gallery</Text></AnimatedPressable>
        <AnimatedPressable onPress={capturePhoto} style={styles.captureOuter}><View style={styles.captureInner}><Ionicons name="camera" size={28} color="#111" /></View></AnimatedPressable>
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={flashEnabled ? 'Turn flash off' : 'Turn flash on'} onPress={toggleFlash} style={styles.cameraSideControl}><Ionicons name={flashEnabled ? 'flash' : 'flash-outline'} size={23} color={flashEnabled ? ORANGE : '#fff'} /><Text style={styles.cameraControlLabel}>{flashEnabled ? 'Flash on' : 'Flash'}</Text></AnimatedPressable>
      </View>
      {image ? <AnimatedPressable onPress={onAnalyse} style={styles.quickAnalyse}><Text style={styles.quickAnalyseText}>{isAnalysing ? 'ANALYSING…' : 'ANALYSE CAPTURED LABEL'}</Text><Ionicons name="arrow-forward" size={17} color="#17100b" /></AnimatedPressable> : null}
      {cameraError ? <Text style={styles.cameraError}>{cameraError}</Text> : null}
      {flashMessage ? <Text style={styles.cameraError}>{flashMessage}</Text> : null}
      {analysisMessage ? <Text style={styles.cameraError}>{analysisMessage}</Text> : null}
    </View>
  );
}


const discoveryFeatures = [
  { icon: 'git-compare', title: 'Product Compare', detail: 'Compare labels side by side.', body: 'Compare two or more scanned products across ingredients, nutrition values, allergens, serving sizes and declared claims. FOODDiT should explain each difference rather than assign an unexplained winner.' },
  { icon: 'fingerprint', title: 'Product DNA', detail: 'A complete product profile.', body: 'Build a structured profile from the package: ingredient list, nutrition panel, allergens, additives, claims, origin and label confidence. Declared facts and independently verified information stay separate.' },
  { icon: 'barcode-scan', title: 'Label Change Detection', detail: 'Spot changes between packs.', body: 'Compare two label scans and highlight changes in ingredients, nutrition, allergen statements, serving sizes and packaging claims. The app should show exactly what changed and when each scan was made.' },
  { icon: 'shield-check-outline', title: 'Claim Check', detail: 'Examine marketing claims.', body: 'Check claims such as natural, high-protein or no added sugar against the visible label and credible evidence. A claim is not treated as proof simply because it is printed on a package.' },
  { icon: 'graph-outline', title: 'Ingredient Graph', detail: 'See ingredient connections.', body: 'Explore ingredient functions, common names, related additives and available evidence. Unverified links and uncertain interpretations must be clearly labelled.' },
  { icon: 'chat-question-outline', title: 'Ask FOODDiT', detail: 'Ask questions about a label.', body: 'Ask questions about the scanned product and receive answers grounded in the extracted label and cited evidence. FOODDiT should say when the package does not provide enough information.' },
  { icon: 'chart-box-outline', title: 'Evidence Scorecard', detail: 'Understand the trade-offs.', body: 'Show a transparent scorecard across user-selected criteria such as ingredient preferences, declared allergens, nutrition and evidence quality. Avoid a universal health score or unexplained ranking.' },
];
function FeatureToolScreen({ item, savedProducts, onBack, onScan }) {
  const [firstId, setFirstId] = useState('');
  const [secondId, setSecondId] = useState('');
  const [selectedId, setSelectedId] = useState(savedProducts[0]?.id || '');
  const [claim, setClaim] = useState('High protein');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const first = savedProducts.find(p => p.id === firstId);
  const second = savedProducts.find(p => p.id === secondId);
  const selected = savedProducts.find(p => p.id === selectedId);
  const analysis = selected?.analysis || {};
  const isCompare = item.title === 'Product Compare' || item.title === 'Label Change Detection';
  const isClaim = item.title === 'Claim Check';
  const isDNA = item.title === 'Product DNA';
  const isGraph = item.title === 'Ingredient Graph';
  const isAsk = item.title === 'Ask FOODDiT';
  const isScore = item.title === 'Evidence Scorecard';
  const claims = ['High protein', 'Low sugar', 'No added sugar', 'High fibre', 'Low sodium', 'Natural'];
  function valuesFor(product, nutrient) {
    return (product?.analysis?.nutrition || []).filter(n => (n.nutrient || '').toLowerCase() === nutrient.toLowerCase());
  }
  function parseNumber(value) {
    const match = String(value ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : null;
  }
  function checkClaim(product, selectedClaim) {
    if (!product) return 'Save a label report first.';
    const a = product.analysis || {};
    const nutrition = a.nutrition || [];
    const joined = (a.summary || '') + ' ' + (a.ingredients || []).map(x => x.name).join(' ') + ' ' + nutrition.map(x => x.nutrient+' '+x.value+' '+x.basis).join(' ');
    const lower = joined.toLowerCase();
    const find = pattern => nutrition.find(n => pattern.test((n.nutrient || '').toLowerCase()));
    const nutrient = selectedClaim === 'High protein' ? find(/protein/) :
      selectedClaim === 'High fibre' ? find(/fibre|fiber/) :
      selectedClaim === 'Low sodium' ? find(/sodium/) : find(/total sugars|sugars|sugar/);
    if (selectedClaim === 'Natural') return /natural|naturally/.test(lower) ? 'The wording appears in the extracted text. That does not prove the claim or establish compliance.' : 'The wording was not found in the extracted report.';
    if (!nutrient) return 'The required nutrient value was not extracted. This claim cannot be assessed from the saved report.';
    return 'Extracted value: ' + nutrient.value + ' (' + (nutrient.basis || 'serving basis not stated') + '). FOODDiT has not verified the current FSSAI threshold or the full legal conditions for this claim, so this is evidence display, not a pass/fail verdict.';
  }
  function answerQuestion() {
    const q = question.trim().toLowerCase();
    if (!q) { setAnswer('Enter a question about this saved label.'); return; }
    const ingredients = analysis.ingredients || [];
    const nutrition = analysis.nutrition || [];
    const haystack = [analysis.productName, analysis.summary, ...ingredients.map(x => x.name), ...nutrition.map(x => x.nutrient + ' ' + x.value + ' ' + x.basis), ...(analysis.allergens || []), ...(analysis.precautionaryStatements || []), analysis.storageInstructions].filter(Boolean).join(' · ');
    const terms = q.split(/[^a-z0-9]+/).filter(x => x.length > 3);
    const matches = terms.filter(term => haystack.toLowerCase().includes(term));
    if (/allergen|allergy|contains/.test(q)) setAnswer('Declared allergen information extracted: ' + ((analysis.allergens || []).join(', ') || 'No allergen was extracted') + '. Precautionary statements: ' + ((analysis.precautionaryStatements || []).join(', ') || 'None extracted') + '. This is not a guarantee of absence; check the physical package.');
    else if (/ingredient|additive|preservative/.test(q)) setAnswer(ingredients.length ? ingredients.map(x => x.name + (x.purpose ? ' — ' + x.purpose : '')).join('\n') + '\nOnly the listed purpose/evidence fields are available in this saved report; missing evidence is not inferred.' : 'No ingredient list was extracted.');
    else if (/nutrition|sugar|protein|fat|sodium|calor|fibre|fiber/.test(q)) setAnswer(nutrition.length ? nutrition.map(x => x.nutrient + ': ' + x.value + (x.basis ? ' (' + x.basis + ')' : '')).join('\n') : 'No nutrition values were extracted.');
    else if (/store|storage|expire|expiry|date/.test(q)) setAnswer('Storage: ' + (analysis.storageInstructions || 'Not extracted') + '\nDate information: ' + (analysis.dateInformation || 'Not extracted') + '\nA photo cannot establish whether a product is currently safe or fresh.');
    else setAnswer(matches.length ? 'Relevant extracted text: ' + matches.join(', ') + '. Product summary: ' + (analysis.summary || 'Not available') + '. I can only answer from the saved label extraction here; no new web research is performed in this question tool.' : 'I could not find enough relevant information in this saved label. The report does not support a reliable answer.');
  }
  const ingredients = analysis.ingredients || [];
  const sources = ingredients.flatMap(x => x.onlineResearch?.sources || []);
  const completeness = ['ingredients', 'nutrition', 'allergens', 'storageInstructions', 'dateInformation'].filter(k => {
    const v = analysis[k]; return Array.isArray(v) ? v.length > 0 : Boolean(v);
  }).length;
  const confidence = Number(analysis.extractionConfidence);
  const scoreRows = [
    ['Label coverage', completeness + ' of 5 information groups extracted', completeness, 5],
    ['Extraction confidence', Number.isFinite(confidence) ? confidence + '%' : 'Not supplied', Number.isFinite(confidence) ? confidence : null, 100],
    ['Ingredient research', sources.length + ' source records attached', sources.length, Math.max(1, ingredients.length * 2)],
    ['Declared allergen data', (analysis.allergens || []).length + ' allergen entries; absence is not proof of absence', null, null],
  ];
  return <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <AnimatedPressable onPress={onBack} style={styles.backButton}><Ionicons name="arrow-back" size={17} color={ORANGE}/><Text style={styles.backText}>Explore</Text></AnimatedPressable>
    <Eyebrow dot>FOODDiT TOOL</Eyebrow>
    <Text style={styles.heroTitle}>{item.title}</Text>
    <Text style={styles.detailBody}>{isCompare ? (item.title === 'Label Change Detection' ? 'Compare two saved scans of the same product. Differences are based only on extracted text and values.' : 'Compare extracted package information. Values are not silently converted when units or serving bases differ.') : isClaim ? 'Review what the package declares. This tool does not certify legal compliance.' : isDNA ? 'A structured profile assembled from your saved label extraction and any attached research.' : isGraph ? 'Ingredient connections available in the saved report. Missing relationships are not invented.' : isAsk ? 'Ask a question using information already extracted from the saved label.' : isScore ? 'A transparent report-quality scorecard, not a health rating or product recommendation.' : item.body}</Text>
    {savedProducts.length === 0 ? <View style={styles.pantryCard}><Text style={styles.discoveryTitle}>No saved reports yet.</Text><Text style={styles.nearbyMapText}>Scan and save a label to use this tool.</Text><PrimaryButton title="Scan a product" icon="scan-outline" onPress={onScan}/></View> : null}
    {(isDNA || isGraph || isAsk || isScore || isClaim) && savedProducts.length > 0 ? <View style={styles.pantryCard}>
      <Text style={styles.reportHeading}>SELECT SAVED PRODUCT</Text>
      {savedProducts.map(p => <AnimatedPressable key={p.id} onPress={() => {setSelectedId(p.id);setAnswer('');}} style={[styles.compareChoice, selectedId===p.id&&styles.compareChoiceActive]}><Text style={styles.discoveryTitle}>{p.productName}</Text><Ionicons name={selectedId===p.id?'radio-button-on':'radio-button-off'} size={18} color={ORANGE}/></AnimatedPressable>)}
    </View> : null}
    {isCompare && savedProducts.length >= 2 ? <View style={styles.pantryCard}>
      <Text style={styles.reportHeading}>{item.title === 'Label Change Detection' ? 'EARLIER / FIRST SCAN' : 'FIRST PRODUCT'}</Text>
      {savedProducts.map(p => <AnimatedPressable key={'a'+p.id} onPress={() => setFirstId(p.id)} style={[styles.compareChoice,firstId===p.id&&styles.compareChoiceActive]}><Text style={styles.discoveryTitle}>{p.productName}</Text><Ionicons name={firstId===p.id?'radio-button-on':'radio-button-off'} size={18} color={ORANGE}/></AnimatedPressable>)}
      <Text style={styles.reportHeading}>{item.title === 'Label Change Detection' ? 'LATER / SECOND SCAN' : 'SECOND PRODUCT'}</Text>
      {savedProducts.map(p => <AnimatedPressable key={'b'+p.id} onPress={() => setSecondId(p.id)} style={[styles.compareChoice,secondId===p.id&&styles.compareChoiceActive]}><Text style={styles.discoveryTitle}>{p.productName}</Text><Ionicons name={secondId===p.id?'radio-button-on':'radio-button-off'} size={18} color={ORANGE}/></AnimatedPressable>)}
      {first && second && first.id !== second.id ? <View>
        <Text style={styles.reportHeading}>NUTRITION DIFFERENCES</Text>
        {['Energy','Calories','Protein','Carbohydrate','Total sugars','Added sugars','Total fat','Saturated fat','Fibre','Sodium','Salt'].map(n => {
          const a=valuesFor(first,n)[0], b=valuesFor(second,n)[0];
          const sameBasis = a && b && String(a.basis||'').trim().toLowerCase()===String(b.basis||'').trim().toLowerCase();
          const av=parseNumber(a?.value), bv=parseNumber(b?.value);
          const diff=sameBasis && av!==null && bv!==null ? bv-av : null;
          return <View key={n} style={styles.compareRow}><Text style={styles.compareMetric}>{n}</Text><Text style={styles.compareValue}>{first.productName}: {a ? a.value+' · '+(a.basis||'basis not stated') : 'Not declared'}</Text><Text style={styles.compareValue}>{second.productName}: {b ? b.value+' · '+(b.basis||'basis not stated') : 'Not declared'}</Text><Text style={styles.nearbyDisclaimer}>{diff===null ? 'Difference not calculated: values or matching bases unavailable.' : 'Change from first to second: '+(diff>0?'+':'')+diff}</Text></View>;
        })}
        <Text style={styles.reportHeading}>INGREDIENT LIST CHANGES</Text>
        {(() => {const names=p=>(p.analysis?.ingredients||[]).map(x=>String(x.name||'').trim().toLowerCase()).filter(Boolean);const aa=names(first),bb=names(second);return <Text style={styles.reportLine}>Added: {bb.filter(x=>!aa.includes(x)).join(', ')||'None detected'}{"\n"}Removed: {aa.filter(x=>!bb.includes(x)).join(', ')||'None detected'}{"\n"}Allergen declarations: {JSON.stringify(first.analysis?.allergens||[])} → {JSON.stringify(second.analysis?.allergens||[])}</Text>;})()}
        <Text style={styles.reportSafety}>Differences can reflect OCR or extraction errors. Confirm them against both physical packages. Numeric differences are calculated only when the extracted serving bases match; unit equivalence is not assumed.</Text>
      </View> : <Text style={styles.nearbyDisclaimer}>Choose two different saved reports.</Text>}
    </View> : null}
    {isClaim && selected ? <View style={styles.pantryCard}><Text style={styles.reportHeading}>SELECT A CLAIM</Text>{claims.map(c=><AnimatedPressable key={c} onPress={()=>setClaim(c)} style={[styles.compareChoice,claim===c&&styles.compareChoiceActive]}><Text style={styles.discoveryTitle}>{c}</Text><Ionicons name={claim===c?'radio-button-on':'radio-button-off'} size={18} color={ORANGE}/></AnimatedPressable>)}<Text style={styles.reportHeading}>LABEL EVIDENCE</Text><Text style={styles.nearbyMapText}>{checkClaim(selected,claim)}</Text><Text style={styles.reportSafety}>No legal threshold database is connected to this check. Do not interpret this as a regulatory pass or fail.</Text></View> : null}
    {isDNA && selected ? <View style={styles.pantryCard}>
      <Text style={styles.reportHeading}>PRODUCT IDENTITY</Text><Text style={styles.discoveryTitle}>{selected.productName}</Text><Text style={styles.nearbyDisclaimer}>Saved {new Date(selected.savedAt).toLocaleString()}</Text>
      <Text style={styles.reportHeading}>PROFILE</Text>
      {[['Summary',analysis.summary],['Ingredients',ingredients.map(x=>x.name).join(', ')],['Nutrition', (analysis.nutrition||[]).map(x=>x.nutrient+': '+x.value+(x.basis?' ('+x.basis+')':'')).join('\n')],['Allergens',(analysis.allergens||[]).join(', ')],['Precautionary statements',(analysis.precautionaryStatements||[]).join(', ')],['Storage',analysis.storageInstructions],['Date information',analysis.dateInformation],['Extraction confidence',analysis.extractionConfidence],['Unclear or missing',(analysis.unclearOrMissing||[]).join(', ')]].map(([label,value])=><View key={label} style={styles.compareRow}><Text style={styles.compareMetric}>{label.toUpperCase()}</Text><Text style={styles.compareValue}>{value===undefined||value===null||value===''?'Not available in saved report':String(value)}</Text></View>)}
      <Text style={styles.reportSafety}>This profile reflects extracted label content. It does not independently authenticate the manufacturer, origin, batch or product identity.</Text>
    </View> : null}
    {isGraph && selected ? <View style={styles.pantryCard}><Text style={styles.reportHeading}>INGREDIENT CONNECTIONS</Text>{ingredients.length ? ingredients.map((x,i)=><View key={i} style={styles.compareRow}><Text style={styles.discoveryTitle}>{x.name}</Text><Text style={styles.nearbyMapText}>Function: {x.purpose||'Not established in this report'}</Text><Text style={styles.nearbyDisclaimer}>Evidence: {x.evidence||'No evidence summary attached'}</Text>{x.onlineResearch ? <Text style={styles.nearbyDisclaimer}>Research status: {x.onlineResearch.status||'Returned'} · Sources: {(x.onlineResearch.sources||[]).map(y=>y.name||y.title||'Source').join(', ')||'No named source'}</Text> : <Text style={styles.nearbyDisclaimer}>No online research record attached.</Text>}</View>) : <Text style={styles.nearbyMapText}>No ingredients were extracted.</Text>}<Text style={styles.reportSafety}>This is currently an ingredient evidence list, not a graph of proven biological interactions. Similar names do not establish interaction or effect.</Text></View> : null}
    {isAsk && selected ? <View style={styles.pantryCard}><Text style={styles.reportHeading}>ASK ABOUT THIS LABEL</Text><TextInput value={question} onChangeText={setQuestion} placeholder="e.g. What allergens are declared?" placeholderTextColor="#77747b" multiline style={{minHeight:54,padding:13,borderRadius:12,backgroundColor:'#101012',borderWidth:1,borderColor:'#343238',color:'#fff',textAlignVertical:'top'}}/><PrimaryButton title="Ask FOODDiT" icon="chatbubble-ellipses-outline" onPress={answerQuestion}/>{answer ? <View style={{marginTop:14}}><Text style={styles.reportHeading}>ANSWER FROM SAVED LABEL</Text><Text style={styles.nearbyMapText}>{answer}</Text></View> : null}<Text style={styles.reportSafety}>This first version answers from the saved report only. It does not perform live web research or provide medical advice.</Text></View> : null}
    {isScore && selected ? <View style={styles.pantryCard}><Text style={styles.reportHeading}>EVIDENCE & COVERAGE SCORECARD</Text>{scoreRows.map(([label,detail,value,max])=><View key={label} style={styles.compareRow}><Text style={styles.compareMetric}>{label}</Text><Text style={styles.compareValue}>{detail}</Text>{value!==null ? <View style={{height:6,backgroundColor:'#343238',borderRadius:4,marginTop:8,overflow:'hidden'}}><View style={{height:6,width:(Math.max(0,Math.min(100,value/max*100))+'%'),backgroundColor:ORANGE,borderRadius:4}}/></View> : null}</View>)}<Text style={styles.reportSafety}>This scorecard measures report completeness and attached research only. It is not a nutritional quality, safety, or health score. A missing declaration is not evidence that a product is free of that substance.</Text></View> : null}
  </ScrollView>;
}

function ExploreScreen({ onFeature }) {
  return <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Eyebrow dot>PRODUCT DISCOVERY</Eyebrow>
    <Text style={styles.heroTitle}>Look beyond{ '\n' }<Text style={styles.orange}>the label.</Text></Text>
    <Text style={styles.detailBody}>Tools to compare products, investigate claims and understand the details behind the packaging.</Text>
    <View style={styles.discoveryGrid}>
      {discoveryFeatures.map((item) => <AnimatedPressable key={item.title} onPress={() => onFeature(item)} containerStyle={styles.discoveryCard} style={({pressed}) => [styles.discoveryCardPressable, pressed && styles.pressed]}>
        <View style={styles.discoveryIcon}><MaterialCommunityIcons name={item.icon} size={22} color={ORANGE} /></View>
        <Text style={styles.discoveryTitle}>{item.title}</Text>
        <Text style={styles.discoveryDetail}>{item.detail}</Text>
        <View style={styles.discoveryMore}><Text style={styles.discoveryMoreText}>Explore feature</Text><Ionicons name="arrow-up-right" size={15} color={ORANGE} /></View>
      </AnimatedPressable>)}
    </View>
  </ScrollView>;
}
function NearbyScreen({ savedProducts = [] }) {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState(null);
  const [shops, setShops] = useState([]);
  const [alternatives, setAlternatives] = useState([]);
  const [message, setMessage] = useState('Find grocery stores and discover alternative products using your current location.');
  const [error, setError] = useState('');

  async function findNearby() {
    setLoading(true);
    setError('');
    setShops([]);
    setAlternatives([]);
    setMessage('Getting your location…');
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Location search is currently available in the FOODDiT website. Open the website in your browser and allow location access.');
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(async position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      setLocation({ lat, lon });
      setMessage('Searching nearby stores and product alternatives…');
      const tasks = [];
      tasks.push(fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: 'data=' + encodeURIComponent('[out:json][timeout:20];(node(around:3500,' + lat + ',' + lon + ')["shop"~"supermarket|convenience|grocery"];way(around:3500,' + lat + ',' + lon + ')["shop"~"supermarket|convenience|grocery"];);out center 20;')
      }).then(response => { if (!response.ok) throw new Error('Nearby store search is temporarily unavailable.'); return response.json(); }));
      const savedName = savedProducts[0]?.productName;
      if (savedName) {
        const terms = encodeURIComponent(savedName);
        tasks.push(fetch('https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + terms + '&search_simple=1&action=process&json=1&page_size=12').then(response => { if (!response.ok) throw new Error('Product catalogue search is temporarily unavailable.'); return response.json(); }));
      }
      const results = await Promise.allSettled(tasks);
      const storeResult = results[0];
      if (storeResult.status === 'fulfilled') {
        const items = (storeResult.value.elements || []).map(item => ({
          id: item.id,
          name: item.tags?.name || (item.tags?.shop === 'supermarket' ? 'Supermarket' : 'Grocery store'),
          lat: item.lat ?? item.center?.lat,
          lon: item.lon ?? item.center?.lon,
          type: item.tags?.shop || 'shop'
        })).filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lon));
        setShops(items);
      } else {
        setError(storeResult.reason?.message || 'Could not load nearby stores.');
      }
      if (results[1]?.status === 'fulfilled') {
        const products = (results[1].value.products || []).filter(p => p.product_name && p.code).slice(0, 8).map(p => ({
          id: p.code,
          name: p.product_name,
          brand: p.brands || 'Brand not listed',
          nutriScore: p.nutriscore_grade || null,
          nova: p.nova_group || null,
          url: 'https://world.openfoodfacts.org/product/' + p.code
        }));
        setAlternatives(products);
      } else if (savedName) {
        setMessage('Nearby stores loaded. Product alternatives could not be retrieved right now.');
      } else {
        setMessage('Nearby stores loaded. Save a product in Pantry to search for comparable catalogue entries.');
      }
      if (storeResult.status === 'fulfilled' && (storeResult.value.elements || []).length === 0) {
        setMessage('No mapped grocery stores were found within 3.5 km. Map coverage may be incomplete.');
      } else if (storeResult.status === 'fulfilled') {
        setMessage('Search completed. Store listings come from OpenStreetMap; product matches come from Open Food Facts and are not live store inventory.');
      }
      setLoading(false);
    }, geoError => {
      const reason = geoError.code === 1 ? 'Location permission was denied. Allow location access in your browser settings and retry.' : geoError.code === 2 ? 'Your location could not be determined. Check device location services and retry.' : 'Location request timed out. Retry with location services enabled.';
      setError(reason);
      setMessage('');
      setLoading(false);
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  }

  return <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Eyebrow dot>LOCAL PRODUCT DISCOVERY</Eyebrow>
    <Text style={styles.heroTitle}>Better choices,{ '\\n' }closer by.</Text>
    <Text style={styles.detailBody}>Find mapped grocery stores nearby and explore catalogue alternatives to products saved in your Pantry.</Text>
    <View style={styles.pantryCard}>
      <View style={styles.nearbyMapIcon}><Ionicons name="location-outline" size={27} color={ORANGE}/></View>
      <Text style={styles.discoveryTitle}>Search around your location</Text>
      <Text style={styles.nearbyMapText}>FOODDiT uses your browser's location permission to search within approximately 3.5 km. Your coordinates are used for this search and are not saved to your Pantry.</Text>
      <PrimaryButton title={loading ? 'Searching…' : 'Find nearby options'} icon="navigate-outline" onPress={findNearby}/>
      {message ? <Text style={styles.nearbyMapText}>{message}</Text> : null}
      {error ? <Text style={styles.cameraError}>{error}</Text> : null}
    </View>
    {shops.length > 0 ? <View style={styles.pantryCard}>
      <Text style={styles.reportHeading}>NEARBY GROCERY STORES · {shops.length}</Text>
      {shops.map(shop => <Pressable key={shop.id} onPress={() => Linking.openURL('https://www.openstreetmap.org/?mlat=' + shop.lat + '&mlon=' + shop.lon + '#map=17/' + shop.lat + '/' + shop.lon)} style={{paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#343137'}}>
        <Text style={styles.discoveryTitle}>{shop.name}</Text>
        <Text style={styles.nearbyDisclaimer}>{shop.type} · Open map ↗</Text>
      </Pressable>)}
    </View> : null}
    {alternatives.length > 0 ? <View style={styles.pantryCard}>
      <Text style={styles.reportHeading}>PRODUCT CATALOGUE MATCHES</Text>
      <Text style={styles.nearbyDisclaimer}>These are catalogue matches, not confirmed healthier choices or proof of local availability. Compare the full labels before deciding.</Text>
      {alternatives.map(product => <Pressable key={product.id} onPress={() => Linking.openURL(product.url)} style={{paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#343137'}}>
        <Text style={styles.discoveryTitle}>{product.name}</Text>
        <Text style={styles.nearbyMapText}>{product.brand}{product.nutriScore ? ' · Nutri-Score ' + product.nutriScore.toUpperCase() : ''}{product.nova ? ' · NOVA ' + product.nova : ''}</Text>
        <Text style={styles.nearbyDisclaimer}>View catalogue record ↗</Text>
      </Pressable>)}
    </View> : null}
    {location ? <Text style={styles.nearbyDisclaimer}>Location search completed for this session. Store map data may be incomplete, and catalogue entries do not indicate stock at nearby shops.</Text> : null}
    {savedProducts.length === 0 ? <Text style={styles.nearbyDisclaimer}>Tip: save a scanned product to Pantry first. FOODDiT can then search the public product catalogue for related entries.</Text> : null}
  </ScrollView>;
}

function PantryScreen({ onScan, savedProducts, onRemove, onOpen }) {
  return <ScrollView contentContainerStyle={styles.content}>
    <Eyebrow dot>SMART PANTRY · ON THIS DEVICE</Eyebrow>
    <Text style={styles.heroTitle}>Know what’s{ '\n' }<Text style={styles.orange}>in stock.</Text></Text>
    <Text style={styles.detailBody}>Your saved label analyses, stored locally on this device.</Text>
    {savedProducts.length === 0 ? <View style={styles.pantryCard}>
      <View style={styles.pantryIcon}><Ionicons name="file-tray-stacked-outline" size={25} color={ORANGE}/></View>
      <Text style={styles.discoveryTitle}>Your pantry is empty.</Text>
      <Text style={styles.nearbyMapText}>Analyse a food label, then save its report here.</Text>
      <PrimaryButton title="Scan a product" icon="scan-outline" onPress={onScan}/>
    </View> : savedProducts.map((item) => <View key={item.id} style={styles.pantrySavedCard}>
      <AnimatedPressable onPress={() => onOpen(item)} style={{flex:1}}>
        <Text style={styles.discoveryTitle}>{item.productName || 'Unnamed product'}</Text>
        <Text style={styles.nearbyMapText}>Saved {new Date(item.savedAt).toLocaleDateString()} · {item.analysis?.ingredients?.length || 0} ingredients extracted</Text>
        <Text style={styles.pantryOpen}>OPEN LABEL REPORT  →</Text>
      </AnimatedPressable>
      <AnimatedPressable accessibilityRole="button" accessibilityLabel={'Remove '+(item.productName || 'product')} onPress={() => onRemove(item.id)} style={styles.pantryRemove}><Ionicons name="trash-outline" size={18} color="#ff9b78"/></AnimatedPressable>
    </View>)}
    <Text style={styles.nearbyDisclaimer}>Saved reports remain on this device. They are not cloud-synced. Package dates and extracted text do not establish whether food is safe to eat.</Text>
  </ScrollView>;
}

function SavedReportScreen({ item, onBack }) {
  const a = item.analysis || {};
  return <ScrollView contentContainerStyle={styles.content}>
    <AnimatedPressable onPress={onBack} style={styles.backButton}><Ionicons name="arrow-back" size={17} color={ORANGE}/><Text style={styles.backText}>Pantry</Text></AnimatedPressable>
    <Eyebrow dot>SAVED LABEL REPORT</Eyebrow>
    <Text style={styles.heroTitle}>{item.productName || 'Food label'}</Text>
    <Text style={styles.detailBody}>{a.summary || 'No summary was saved.'}</Text>
    <Text style={styles.reportHeading}>INGREDIENTS</Text>
    {(a.ingredients || []).map((x,i) => <Text key={i} style={styles.reportLine}>• {x.name}: {x.purpose}</Text>)}
    <Text style={styles.reportHeading}>NUTRITION</Text>
    {(a.nutrition || []).map((x,i) => <Text key={i} style={styles.reportLine}>• {x.nutrient}: {x.value} {x.basis}</Text>)}
    <Text style={styles.reportHeading}>ALLERGENS</Text>
    {(a.allergens || []).map((x,i) => <Text key={i} style={styles.reportLine}>• {x}</Text>)}
    {(a.precautionaryStatements || []).map((x,i) => <Text key={i} style={styles.reportLine}>• May contain: {x}</Text>)}
    <Text style={styles.reportHeading}>STORAGE & DATES</Text>
    <Text style={styles.reportLine}>{a.storageInstructions || 'Not extracted.'}</Text>
    {(a.dateInformation || []).map((x,i) => <Text key={i} style={styles.reportLine}>• {x}</Text>)}
    <Text style={styles.reportSafety}>{a.safetyNote || 'Check the physical package and official instructions.'}</Text>
  </ScrollView>;
}

function PlaceholderScreen({ type, onScan }) {
  const saved = type === 'Saved';
  return (
    <View style={[styles.content, styles.emptyPage]}>
      <Eyebrow>{saved ? 'YOUR FOOD LIBRARY' : 'YOUR SETTINGS'}</Eyebrow>
      <View style={styles.emptyIcon}><Ionicons name={saved ? 'document-text-outline' : 'person-outline'} size={29} color={ORANGE} /></View>
      <Text style={styles.heroTitle}>{saved ? <>Your saved{ '\n' }<Text style={styles.orange}>products.</Text></> : <>Your food{ '\n' }<Text style={styles.orange}>preferences.</Text></>}</Text>
      <Text style={styles.emptyDescription}>{saved ? 'Products you analyse can live here, ready when you need them. Your library is not connected yet.' : 'Dietary preferences, allergies and privacy controls will be managed here. Profiles are not connected yet.'}</Text>
      {saved && <PrimaryButton title="Scan a product" icon="scan-outline" onPress={onScan} />}
    </View>
  );
}

function AppContent() {
  const [activeTab, setActiveTab] = useState('Home');
  const [image, setImage] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [imageMimeType, setImageMimeType] = useState('image/jpeg');
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedInsight, setSelectedInsight] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [analysisMessage, setAnalysisMessage] = useState('');
  const [scanStage, setScanStage] = useState('scan');
  const [savedProducts, setSavedProducts] = useState([]);
  const [savedReport, setSavedReport] = useState(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('fooddit.savedProducts').then(raw => {
      if (active && raw) {
        try { setSavedProducts(JSON.parse(raw)); } catch (_) { setSavedProducts([]); }
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function saveCurrentProduct(customName = '') {
    if (!analysisResult) return;
    const record = {
      id: String(Date.now()),
      productName: customName || analysisResult.productName || 'Food label',
      savedAt: new Date().toISOString(),
      analysis: analysisResult,
    };
    const next = [record, ...savedProducts];
    try {
      await AsyncStorage.setItem('fooddit.savedProducts', JSON.stringify(next));
      setSavedProducts(next);
      setAnalysisMessage('Saved to your Pantry on this device.');
    } catch (_) {
      setAnalysisMessage('Could not save this report on the device. Check available storage and try again.');
    }
  }

  async function removeSavedProduct(id) {
    const next = savedProducts.filter(item => item.id !== id);
    setSavedProducts(next);
    try { await AsyncStorage.setItem('fooddit.savedProducts', JSON.stringify(next)); } catch (_) {}
  }

  async function chooseImage(useCamera) {
    setCameraError('');
    setAnalysisMessage('');
    setAnalysisResult(null);
    try {
      if (useCamera && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setCameraError('Camera permission was not granted. Allow camera access in device settings, then try again.');
          return;
        }
      }
      if (!useCamera) {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted && Platform.OS !== 'web') {
          setCameraError('Photo library permission was not granted. Check device settings and try again.');
          return;
        }
      }
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.85, base64: true })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.85, base64: true });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const asset = result.assets[0];
        setImage(asset.uri);
        setImageBase64(asset.base64 || null);
        setImageMimeType(asset.mimeType || 'image/jpeg');
        setScanStage('scan');
      }
    } catch (error) {
      setCameraError(Platform.OS === 'web'
        ? 'The browser could not open the camera picker. Try choosing a photo from your library.'
        : 'The camera could not be opened. Check camera permission and try again.');
    }
  }

  async function analyseManualLabel(text) {
    setAnalysisMessage('');
    let result;
    try {
      result = analyseLabelText(text);
    } catch (error) {
      setAnalysisMessage(error.message || 'Could not analyse the supplied label text.');
      return;
    }
    setIsAnalysing(true);
    try {
      const { data: authData } = await supabase.auth.getSession();
      let accessToken = authData?.session?.access_token;
      if (!accessToken) {
        const signedIn = await supabase.auth.signInAnonymously();
        accessToken = signedIn.data?.session?.access_token;
      }
      if (accessToken && result.ingredients?.length) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 18000);
        try {
          const response = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/analyze-label', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + accessToken },
            body: JSON.stringify({ ingredients: result.ingredients.map(item => item.name) }),
            signal: controller.signal
          });
          const payload = await response.json();
          if (response.ok && Array.isArray(payload.ingredientResearch)) {
            for (const entry of payload.ingredientResearch) {
              const item = result.ingredients.find(x => String(x.name).toLowerCase() === String(entry.ingredientName).toLowerCase());
              if (item) item.onlineResearch = entry.research;
            }
            result.ingredientResearchSummary = { researched: payload.ingredientResearch.length, source: 'FOODDiT multi-source ingredient library' };
          }
        } finally {
          clearTimeout(timeout);
        }
      }
    } catch (_) {
      result.ingredientResearchSummary = { researched: 0, source: 'FOODDiT multi-source ingredient library', note: 'Online lookup was unavailable; the offline label analysis is still shown.' };
    }
    setImage(null);
    setImageBase64(null);
    setAnalysisResult(result);
    setScanStage('results');
    setIsAnalysing(false);
  }

  async function analyseLabel() {
    if (isAnalysing) return;
    setAnalysisMessage('');
    setAnalysisResult(null);
    if (!imageBase64) { setAnalysisMessage('The image data was not attached. Choose the photo again and retry.'); return; }
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) { setAnalysisMessage('The AI backend is missing its Supabase configuration.'); return; }
    setIsAnalysing(true);
    let timeoutId;
    try {
      const endpoint = SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/analyze-label';
      const { data: authData } = await supabase.auth.getSession();
      let accessToken = authData?.session?.access_token;
      if (!accessToken) {
        const signedIn = await supabase.auth.signInAnonymously();
        if (signedIn.error) throw new Error('FOODDiT could not sign in anonymously. Check that anonymous sign-in is enabled in Supabase Auth.');
        accessToken = signedIn.data?.session?.access_token;
      }
      if (!accessToken) throw new Error('Could not establish a secure session with FOODDiT.');
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 60000);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + accessToken },
        body: JSON.stringify({ imageBase64, mimeType: imageMimeType }),
        signal: controller.signal
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'The analysis service returned an error.');
      if (!payload?.result) throw new Error('The AI service returned an empty report. Retry with a clearer label photo.');
      setAnalysisResult(payload.result);
      setScanStage('results');
    } catch (error) {
      setAnalysisMessage(error?.name === 'AbortError'
        ? 'Analysis took longer than 60 seconds and was stopped. Try a clearer, smaller photo or retry later.'
        : (error.message || 'Could not connect to FOODDiT analysis.'));
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setIsAnalysing(false);
    }
  }

  function openPhotoOptions() {
    if (Platform.OS === 'web') {
      chooseImage(true);
      return;
    }
    Alert.alert('Add a label photo', 'Choose how to add the package label.', [
      { text: 'Take photo', onPress: () => chooseImage(true) },
      { text: 'Photo library', onPress: () => chooseImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#09090a" />
      <View style={styles.header}>
        <AnimatedPressable onPress={() => setActiveTab('Home')} accessibilityRole="button" accessibilityLabel="FOODDiT home"><Brand /></AnimatedPressable>
        <AnimatedPressable onPress={() => setActiveTab('Profile')} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Profile"><Ionicons name="person-outline" size={18} color="#c9c7c5" /></AnimatedPressable>
      </View>
      <View style={styles.screen}>
        {activeTab === 'Home' && !selectedInsight && <HomeScreen onScan={() => setActiveTab('Scan')} onInsight={setSelectedInsight} />}
        {activeTab === 'Home' && selectedInsight && <InsightScreen item={selectedInsight} onBack={() => setSelectedInsight(null)} onScan={() => { setSelectedInsight(null); setActiveTab('Scan'); }} />}
        {activeTab === 'Explore' && !selectedInsight && <ExploreScreen onFeature={setSelectedInsight} />}
        {activeTab === 'Explore' && selectedInsight && <FeatureToolScreen item={selectedInsight} savedProducts={savedProducts} onBack={() => setSelectedInsight(null)} onScan={() => { setSelectedInsight(null); setActiveTab('Scan'); }} />}
        {activeTab === 'Nearby' && <NearbyScreen savedProducts={savedProducts} />}
        {activeTab === 'Pantry' && (savedReport ? <SavedReportScreen item={savedReport} onBack={() => setSavedReport(null)} /> : <PantryScreen onScan={() => setActiveTab('Scan')} savedProducts={savedProducts} onRemove={removeSavedProduct} onOpen={setSavedReport} />)}
        {activeTab === 'Scan' && <ScanScreen image={image} onChoose={() => chooseImage(false)} onManualText={analyseManualLabel} onPhotoError={(message) => setCameraError(message)} onPhoto={(asset) => { setCameraError(''); setImage(asset.uri); setImageBase64(asset.base64 || null); setImageMimeType(asset.mimeType || 'image/jpeg'); setAnalysisResult(null); setAnalysisMessage(''); setScanStage('scan'); }} onRemove={() => { setImage(null); setImageBase64(null); setAnalysisMessage(''); setAnalysisResult(null); setScanStage('scan'); }} cameraError={cameraError} analysisMessage={analysisMessage} onAnalyse={analyseLabel} isAnalysing={isAnalysing} analysisResult={analysisResult} onSave={saveCurrentProduct} stage={scanStage} setStage={setScanStage} />}
        {activeTab === 'Profile' && <PlaceholderScreen type={activeTab} onScan={() => setActiveTab('Scan')} />}
      </View>
      <View style={styles.tabBar}>
        {tabs.map(tab => {
          const active = activeTab === tab.key;
          return (
            <AnimatedPressable key={tab.key} onPress={() => setActiveTab(tab.key)} style={styles.tabItem} accessibilityRole="tab" accessibilityState={{ selected: active }}>
              <Ionicons name={active ? tab.activeIcon : tab.icon} size={21} color={active ? ORANGE : '#77747c'} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </AnimatedPressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold,
    Inter_700Bold, Inter_800ExtraBold, Inter_900Black,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const id = 'fooddit-montserrat-font';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap';
    document.head.appendChild(link);
  }, []);

  if (Platform.OS === 'android' && !fontsLoaded) return null;
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const styles = StyleSheet.create({

  cameraScreen: { flex: 1, backgroundColor: '#09090a', overflow: 'hidden' },
  cameraPermission: { ...StyleSheet.absoluteFillObject, zIndex: 5, elevation: 5, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#09090a' },
  cameraPermissionTitle: { color: '#fff', fontSize: 19, fontWeight: '800', marginTop: 16 },
  cameraPermissionText: { color: '#aaa', fontSize: 12, textAlign: 'center', marginTop: 8 },
  permissionButton: { marginTop: 20, backgroundColor: ORANGE, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 14 },
  permissionButtonText: { color: '#160d08', fontWeight: '800' },
  cameraShadeTop: { pointerEvents: "none", position: 'absolute', top: 0, left: 0, right: 0, height: 100, backgroundColor: 'rgba(0,0,0,0.38)' },
  cameraTopBar: { position: 'absolute', top: 12, left: 18, right: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  referenceRound: { width: 43, height: 43, borderRadius: 15, backgroundColor: 'rgba(45,45,49,0.88)', alignItems: 'center', justifyContent: 'center' },
  referenceHeader: { color: '#fff', fontSize: 16, fontWeight: '800' },
  cameraCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  scanningPill: { backgroundColor: ORANGE, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 16 },
  scanningDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#1b1009' },
  scanningText: { color: '#1b1009', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  scanFrame: { width: '100%', height: 300, maxWidth: 340, position: 'relative' },
  scanCorner: { position: 'absolute', width: 58, height: 58, borderColor: '#fff' },
  cornerTL: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 30 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 30 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 30 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 30 },
  scanLine: { position: 'absolute', top: '50%', left: 8, right: 8, height: 2, backgroundColor: 'rgba(255,255,255,0.8)' },
  scanInstruction: { color: '#fff', fontSize: 11, textAlign: 'center', marginTop: 20, textShadowColor: '#000', textShadowRadius: 5 },
  cameraBottom: { position: 'absolute', bottom: 26, left: 30, right: 30, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cameraSideControl: { width: 58, alignItems: 'center', gap: 6 },
  cameraControlLabel: { color: '#fff', fontSize: 9, fontWeight: '700' },
  captureOuter: { width: 82, height: 82, borderRadius: 41, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  captureInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  quickAnalyse: { position: 'absolute', bottom: 122, alignSelf: 'center', backgroundColor: ORANGE, paddingHorizontal: 17, paddingVertical: 13, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickAnalyseText: { color: '#17100b', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  referenceScreen: { flex: 1, backgroundColor: '#09090a', paddingHorizontal: 17, paddingTop: 12, paddingBottom: 15 },
  referenceTop: { height: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  analysisImageWrap: { flex: 1, marginTop: 12, marginBottom: 12, position: 'relative', justifyContent: 'center', alignItems: 'center' },
  analysisHeroImage: { width: '100%', height: '100%' },
  floatTag: { position: 'absolute', backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  floatTagText: { color: '#111', fontSize: 9, fontWeight: '900' },
  analysisBottomCard: { minHeight: 88, padding: 12, borderRadius: 23, backgroundColor: '#19191c', borderWidth: 1, borderColor: '#303034', flexDirection: 'row', alignItems: 'center', gap: 12 },
  analysisThumb: { width: 54, height: 54, borderRadius: 14, backgroundColor: '#333' },
  analysisBottomTitle: { color: '#fff', fontSize: 13, fontWeight: '800' },
  analysisBottomMeta: { color: '#aaa', fontSize: 9, marginTop: 5 },
  analysisArrow: { width: 44, height: 44, borderRadius: 15, backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center' },
  resultsScreen: { flex: 1, backgroundColor: '#09090a' },
  resultsContent: { paddingBottom: 24 },
  resultsPhotoWrap: { height: 310, position: 'relative', backgroundColor: '#151517' },
  resultsPhoto: { width: '100%', height: '100%' },
  resultsBack: { position: 'absolute', top: 14, left: 16, width: 43, height: 43, borderRadius: 15, backgroundColor: 'rgba(30,30,32,0.8)', alignItems: 'center', justifyContent: 'center' },
  resultsSheet: { marginTop: -28, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 25, paddingBottom: 30, backgroundColor: '#151517', borderTopWidth: 1, borderColor: '#29292d' },
  resultChips: { flexDirection: 'row', justifyContent: 'flex-start', gap: 8 },
  resultChip: { color: '#ddd', fontSize: 8, letterSpacing: 1, fontWeight: '900', borderWidth: 1, borderColor: '#39393d', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  resultsTitle: { color: '#fff', fontSize: 25, lineHeight: 31, textAlign: 'center', fontWeight: '900', marginTop: 14 },
  resultsSubtitle: { color: '#aaa', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 7, marginBottom: 21 },
  nutritionGrid: { flexDirection: 'row', gap: 8 },
  nutritionTile: { flex: 1, minHeight: 112, borderRadius: 17, padding: 12, justifyContent: 'flex-end', backgroundColor: '#252528', borderWidth: 1, borderColor: '#37373b' },
  nutritionTileOrange: { backgroundColor: '#FF7518', borderColor: '#FF7518' },
  nutritionTileBlue: { backgroundColor: '#252528', borderColor: '#37373b' },
  nutritionName: { color: '#fff', fontSize: 10, fontWeight: '700' },
  nutritionValue: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 5 },
  nutritionBasis: { color: 'rgba(255,255,255,0.8)', fontSize: 8, marginTop: 2 },
  addMealButton: { marginTop: 25, minHeight: 57, borderRadius: 17, backgroundColor: '#FF7518', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13 },
  addMealText: { color: '#fff', fontSize: 13, fontWeight: '900' },

  discoveryGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', columnGap: 12, rowGap: 12, marginTop: 8 },
  discoveryCard: { width: '47%', minWidth: 0, flexGrow: 0, flexShrink: 1, minHeight: 172, borderRadius: 18, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d', overflow: 'hidden' },
  discoveryCardPressable: { flex: 1, minHeight: 172, padding: 14 },
  discoveryIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: '#2b1a12', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  discoveryTitle: { color: '#f5f3f1', fontSize: 12, fontWeight: '800' },
  discoveryDetail: { color: '#929096', fontSize: 10, lineHeight: 15, marginTop: 5 },
  discoveryMore: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12 },
  discoveryMoreText: { color: ORANGE, fontSize: 9, fontWeight: '800' },
  nearbyMapCard: { minHeight: 260, padding: 20, borderRadius: 22, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d', alignItems: 'flex-start', justifyContent: 'center', marginTop: 10 },
  nearbyMapIcon: { width: 60, height: 60, borderRadius: 19, backgroundColor: '#2b1a12', alignItems: 'center', justifyContent: 'center', marginBottom: 17 },
  nearbyMapTitle: { color: '#f5f3f1', fontSize: 18, fontWeight: '900', marginBottom: 8 },
  nearbyMapText: { color: '#aaa7ad', fontSize: 11, lineHeight: 18, marginTop: 7, marginBottom: 16 },
  nearbyNote: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 16, marginTop: 14, borderRadius: 16, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d' },
  nearbyDisclaimer: { color: '#77747b', fontSize: 10, lineHeight: 16, marginTop: 16 },
  compareChoice: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#343238', marginTop: 7, backgroundColor: '#1b1a1d' },
  compareChoiceActive: { borderColor: ORANGE, backgroundColor: '#302016' },
  compareRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#343238' },
  compareMetric: { color: ORANGE, fontSize: 10, fontWeight: '900', marginBottom: 5 },
  compareValue: { color: '#e2dfe2', fontSize: 10, lineHeight: 16 },
  pantrySavedCard: { flexDirection: 'row', alignItems: 'center', padding: 16, marginBottom: 10, borderRadius: 17, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d' },
  pantryRemove: { padding: 12, marginLeft: 8 },
  pantryOpen: { color: ORANGE, fontSize: 9, fontWeight: '900', marginTop: 12, letterSpacing: 0.7 },
  pantryCard: { padding: 20, borderRadius: 22, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d', marginTop: 10 },
  pantryIcon: { width: 54, height: 54, borderRadius: 17, backgroundColor: '#2b1a12', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  homeContent: { paddingHorizontal: 22, paddingBottom: 30 },
  homeIntro: { paddingTop: 30, paddingBottom: 23 },
  homeEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  homeHeadline: { color: '#f8f7f5', marginTop: 17, fontSize: 49, lineHeight: 52, letterSpacing: -2.8, fontWeight: '900' },
  homeSubline: { color: '#a6a3a8', fontSize: 12, marginTop: 8 },
  homeScanCard: { minHeight: 222, padding: 21, borderRadius: 25, backgroundColor: ORANGE, overflow: 'hidden' },
  homeScanTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  homeScanEyebrow: { color: '#fff', fontSize: 9, letterSpacing: 1.1, fontWeight: '900' },
  homeScanIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  homeScanTitle: { color: '#fff', fontSize: 29, lineHeight: 33, letterSpacing: -1.2, fontWeight: '900', marginTop: 12 },
  homeScanBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  homeScanAction: { color: '#fff', fontSize: 12, fontWeight: '900' },
  homeScanArrow: { width: 35, height: 35, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  homeSectionHead: { marginTop: 31, marginBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  homeSectionKicker: { color: '#96949a', fontSize: 8, letterSpacing: 1.4, fontWeight: '900' },
  homeSectionTitle: { color: '#f5f3f1', fontSize: 23, fontWeight: '900', letterSpacing: -0.8, marginTop: 6 },
  homeFeatureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  homeFeatureCard: { width: '48.3%', minHeight: 137, padding: 14, borderRadius: 19, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d', justifyContent: 'space-between' },
  homeFeatureCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
  homeFeatureIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: '#2b1a12', alignItems: 'center', justifyContent: 'center' },
  homeFeatureCopy: { flex: 1, gap: 4 },
  homeFeatureTitle: { color: '#f5f3f1', fontSize: 12, fontWeight: '800' },
  homeFeatureDetail: { color: '#929096', fontSize: 10 },
  homeTrust: { marginTop: 17, padding: 16, borderRadius: 17, backgroundColor: '#171719', borderWidth: 1, borderColor: '#29292d', flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  homeTrustTitle: { color: '#f4f2f0', fontSize: 11, fontWeight: '800' },
  homeTrustText: { color: '#99969c', fontSize: 10, lineHeight: 16, marginTop: 5 },
  homeFooter: { color: '#656269', textAlign: 'center', fontSize: 8, letterSpacing: 1.5, fontWeight: '800', marginTop: 22 },
  safeArea: { flex: 1, backgroundColor: '#09090a' },
  screen: { flex: 1 },
  header: { height: 59, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.07)', backgroundColor: '#101012' },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 31, height: 31, borderRadius: 9 },
  brand: { color: '#f8f7f5', fontSize: 25, fontWeight: '800', letterSpacing: -1.8 },
  brandOrange: { color: ORANGE },
  avatar: { width: 37, height: 37, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#1b1b1d', alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 22, paddingBottom: 28 },
  welcome: { paddingTop: 37, paddingBottom: 25 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { color: '#a19fa4', fontSize: 9, letterSpacing: 1.45, fontWeight: '800' },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ORANGE },
  heroTitle: { color: '#f6f5f3', marginTop: 17, marginBottom: 11, fontSize: 47, lineHeight: 51, letterSpacing: -2.8, fontWeight: '800' },
  orange: { color: ORANGE },
  subtitle: { color: '#a19fa4', fontSize: 13, lineHeight: 21, maxWidth: 340 },
  scanHero: { minHeight: 207, padding: 22, borderRadius: 22, borderWidth: 1, borderColor: '#FF7518', backgroundColor: '#FF7518', flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  scanHeroCopy: { zIndex: 1, flex: 1 },
  scanKicker: { color: '#3a1708', fontSize: 8, letterSpacing: 1.05, fontWeight: '800' },
  scanHeroTitle: { color: '#190e09', marginTop: 13, fontSize: 23, lineHeight: 28, letterSpacing: -0.8, fontWeight: '800' },
  scanAction: { color: '#190e09', marginTop: 17, fontSize: 11, fontWeight: '800' },
  scanVisual: { width: 100, height: 100, borderRadius: 26, borderWidth: 1, borderColor: '#d95b0f', backgroundColor: '#d95b0f', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }] },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 16 },
  backText: { color: ORANGE, fontSize: 12, fontWeight: '800' },
  detailIcon: { width: 62, height: 62, borderRadius: 17, marginTop: 30, marginBottom: 22, backgroundColor: '#382016', alignItems: 'center', justifyContent: 'center' },
  detailBody: { color: '#c1bec3', fontSize: 14, lineHeight: 23, marginTop: 4, marginBottom: 25 },
  sectionHeader: { marginTop: 34, marginBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: '#f5f3f1', marginTop: 7, fontSize: 22, fontWeight: '800', letterSpacing: -0.8 },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 11 },
  featureCard: { width: '48%', minHeight: 160, padding: 14, borderRadius: 17, borderWidth: 1, borderColor: '#FF7518', backgroundColor: '#FF7518' },
  featureIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#d95b0f', alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  featureTitle: { color: '#190e09', fontSize: 13, fontWeight: '800' },
  featureDetail: { color: '#4a2412', fontSize: 10, lineHeight: 15, marginTop: 5, minHeight: 31 },
  featureLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  featureLinkText: { color: '#190e09', fontSize: 10, fontWeight: '800' },
  stepsCard: { paddingHorizontal: 16, paddingVertical: 5, borderRadius: 17, borderWidth: 1, borderColor: '#62301e', backgroundColor: '#24130d' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 15 },
  stepNumber: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#3a1b10', alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { color: ORANGE, fontSize: 11, fontWeight: '900' },
  stepCopy: { flex: 1 },
  stepTitle: { color: '#f2f0ee', fontSize: 12, fontWeight: '800' },
  stepDetail: { color: MUTED, fontSize: 10, lineHeight: 15, marginTop: 4 },
  stepDivider: { height: 1, backgroundColor: '#303034' },
  bottomNote: { marginTop: 17, padding: 17, borderRadius: 16, backgroundColor: '#24130d', borderWidth: 1, borderColor: '#62301e' },
  bottomNoteTitle: { color: '#f4f2f0', fontSize: 13, fontWeight: '800' },
  bottomNoteText: { color: MUTED, fontSize: 10, lineHeight: 16, marginTop: 7 },
  insightList: { borderRadius: 17, borderWidth: 1, borderColor: '#29292c', backgroundColor: '#24130d', overflow: 'hidden' },
  insightRow: { minHeight: 72, paddingHorizontal: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 13 },
  rowDivider: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  insightIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#382016', alignItems: 'center', justifyContent: 'center' },
  insightCopy: { flex: 1, gap: 4 },
  insightTitle: { color: '#f2f0ee', fontSize: 11, fontWeight: '800' },
  insightDetail: { color: MUTED, fontSize: 9, lineHeight: 14 },
  trustCard: { marginTop: 17, padding: 16, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,107,44,0.14)', backgroundColor: '#24130d', flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  trustCopy: { flex: 1 },
  trustTitle: { color: '#f2f0ee', fontSize: 10, fontWeight: '800' },
  trustDetail: { color: MUTED, marginTop: 5, fontSize: 9, lineHeight: 15 },
  pageHeading: { paddingTop: 33, paddingBottom: 23 },
  cameraPanel: { minHeight: 310, borderRadius: 21, borderWidth: 1, borderStyle: 'dashed', borderColor: '#8a482d', backgroundColor: '#24130d', alignItems: 'center', justifyContent: 'center', padding: 22 },
  cameraRing: { width: 64, height: 64, borderRadius: 20, marginBottom: 17, borderWidth: 1, borderColor: 'rgba(255,107,44,0.25)', backgroundColor: '#3a1b10', alignItems: 'center', justifyContent: 'center' },
  cameraTitle: { color: '#f5f3f1', fontSize: 15, fontWeight: '800' },
  cameraSubtitle: { color: MUTED, marginTop: 7, fontSize: 10, textAlign: 'center' },
  cameraButton: { marginTop: 21, paddingHorizontal: 17, paddingVertical: 12, borderRadius: 11, backgroundColor: ORANGE, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cameraButtonText: { color: '#190e09', fontSize: 11, fontWeight: '800' },
  cameraHint: { color: '#77747b', marginTop: 17, fontSize: 9 },
  uploadCard: { padding: 14, borderRadius: 19, borderWidth: 1, borderColor: '#62301e', backgroundColor: '#24130d' },
  previewImage: { width: '100%', height: 240, borderRadius: 12, backgroundColor: '#080809' },
  photoStatus: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 15 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#68c68a' },
  photoStatusText: { color: '#9e9ba0', fontSize: 8, letterSpacing: 1, fontWeight: '800' },
  uploadActions: { marginTop: 17, flexDirection: 'row', alignItems: 'center', gap: 12 },
  primaryButton: { minHeight: 42, paddingHorizontal: 15, borderRadius: 11, backgroundColor: ORANGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryButtonText: { color: '#190e09', fontSize: 11, fontWeight: '800' },
  removeButton: { padding: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  removeText: { color: '#aaa7ad', fontSize: 10, fontWeight: '700' },
  reportCard: { marginTop: 18, padding: 16, borderRadius: 16, backgroundColor: '#24130d', borderWidth: 1, borderColor: '#62301e' },
  reportTitle: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 12 },
  reportConfidence: { color: ORANGE, fontSize: 9, fontWeight: '800', marginTop: 7 },
  reportSummary: { color: '#d1ced2', fontSize: 12, lineHeight: 19, marginTop: 14 },
  reportHeading: { color: ORANGE, fontSize: 9, fontWeight: '800', marginTop: 16, marginBottom: 7 },
  reportLine: { color: '#e2dfe2', fontSize: 11, lineHeight: 18, marginBottom: 5 },
  reportSafety: { color: '#c6b7ad', fontSize: 10, lineHeight: 16, marginTop: 18, padding: 12, backgroundColor: '#3a1b10', borderRadius: 10 },
  analysisNotice: { flexDirection: 'row', gap: 11, alignItems: 'flex-start', backgroundColor: '#3a1b10', borderWidth: 1, borderColor: '#63351f', borderRadius: 13, padding: 14, marginTop: 14 },
  analysisNoticeTitle: { color: '#fff', fontSize: 13, fontWeight: '800', marginBottom: 5 },
  analysisNoticeText: { color: '#c9b9ae', fontSize: 12, lineHeight: 18 },
  cameraError: { color: '#ff9b78', backgroundColor: '#2a1711', borderRadius: 10, padding: 12, marginTop: 12, fontSize: 11, lineHeight: 17 },
  guidance: { marginTop: 17, paddingVertical: 13, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  guidanceText: { flex: 1, color: '#a09da3', fontSize: 9, lineHeight: 16 },
  privacy: { paddingTop: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.075)', flexDirection: 'row', alignItems: 'center', gap: 8 },
  privacyText: { flex: 1, color: '#77747b', fontSize: 9 },
  emptyPage: { flex: 1, justifyContent: 'center', paddingTop: 40 },
  emptyIcon: { width: 58, height: 58, borderRadius: 19, marginTop: 35, borderWidth: 1, borderColor: 'rgba(255,107,44,0.2)', backgroundColor: '#3a1b10', alignItems: 'center', justifyContent: 'center' },
  emptyDescription: { color: MUTED, maxWidth: 340, marginBottom: 20, fontSize: 12, lineHeight: 21 },
  tabBar: { minHeight: Platform.OS === 'ios' ? 62 : 65, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 3 : 8, paddingHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)', backgroundColor: '#121214', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  tabItem: { minWidth: 62, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { color: '#77747c', fontSize: 9, fontWeight: '700' },
  tabLabelActive: { color: ORANGE },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },

  dashboardGrid: { flexDirection:'row', flexWrap:'wrap', justifyContent:'space-between', gap:9, marginBottom:12 },
  dashboardTile: { width:'48%', minHeight:91, padding:13, borderRadius:15, backgroundColor:'#211f22', borderWidth:1, borderColor:'#39353b' },
  dashboardValue: { color:'#fff', fontSize:23, fontWeight:'900', marginTop:7 },
  dashboardLabel: { color:'#9a959e', fontSize:8, letterSpacing:0.8, fontWeight:'800', marginTop:2 },
  nutritionHighlights: { flexDirection:'row', flexWrap:'wrap', justifyContent:'space-between', gap:8, marginBottom:17 },
  nutritionHighlight: { width:'48%', padding:12, borderRadius:13, backgroundColor:'#242226', borderWidth:1, borderColor:'#39353b' },
  nutritionHighlightLabel: { color:'#a39da6', fontSize:8, letterSpacing:0.8, fontWeight:'800' },
  nutritionHighlightValue: { color:'#fff', fontSize:18, fontWeight:'900', marginTop:6 },
  nutritionHighlightBasis: { color:'#89838d', fontSize:8, marginTop:4 },
  chartHeading: { color:'#f2eff2', fontSize:11, fontWeight:'800', marginBottom:12 },
  nutritionUnknown: { height:7, borderRadius:5, backgroundColor:'#343137', justifyContent:'center' },
  nutritionUnknownText: { color:'#a39da6', fontSize:7 },
  chartDivider: { height:1, backgroundColor:'#39353b', marginVertical:17 },
  macroStack: { height:16, flexDirection:'row', overflow:'hidden', borderRadius:8, backgroundColor:'#343137' },
  macroSegment: { height:16 },
  macroLegend: { marginTop:12, gap:8 },
  macroLegendItem: { flexDirection:'row', alignItems:'center', gap:8 },
  macroDot: { width:8, height:8, borderRadius:4 },
  macroLegendText: { color:'#c8c2ca', fontSize:9 },
  insightBulletRow: { flexDirection:'row', alignItems:'flex-start', gap:10, marginBottom:13 },
  helpRow: { paddingVertical:10, borderBottomWidth:1, borderBottomColor:'#343137' },
  intelOverview: { flexDirection:'row', padding:14, borderRadius:16, backgroundColor:'#201d20', borderWidth:1, borderColor:'#383238', marginBottom:12 },
  intelOverviewCell: { flex:1, alignItems:'center', gap:4 },
  intelOverviewValue: { color:'#fff', fontSize:21, fontWeight:'900' },
  intelOverviewLabel: { color:'#aaa6ad', fontSize:7, letterSpacing:0.7, fontWeight:'800', textAlign:'center' },
  intelCard: { padding:15, borderRadius:18, backgroundColor:'#1b1a1d', borderWidth:1, borderColor:'#343137', marginBottom:11 },
  intelCardHead: { flexDirection:'row', alignItems:'center', gap:11, marginBottom:14 },
  intelIcon: { width:38, height:38, borderRadius:12, backgroundColor:'#302016', alignItems:'center', justifyContent:'center' },
  intelCardTitle: { color:'#f7f5f3', fontSize:13, fontWeight:'900' },
  intelCardSub: { color:'#918d95', fontSize:9, marginTop:3 },
  nutritionChartRow: { marginBottom:13 },
  nutritionChartTop: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:6 },
  nutritionChartName: { color:'#e9e6e8', fontSize:10, fontWeight:'700' },
  nutritionChartValue: { color:'#fff', fontSize:11, fontWeight:'900' },
  nutritionTrack: { height:7, borderRadius:5, backgroundColor:'#343137', overflow:'hidden' },
  nutritionFill: { height:7, borderRadius:5, backgroundColor:ORANGE },
  nutritionChartBasis: { color:'#85818a', fontSize:8, marginTop:4 },
  intelFootnote: { color:'#8d8991', fontSize:9, lineHeight:14, marginTop:4 },
  intelRow: { flexDirection:'row', alignItems:'flex-start', gap:10, marginBottom:13 },
  intelBullet: { width:7, height:7, borderRadius:4, backgroundColor:ORANGE, marginTop:5 },
  intelTitle: { color:'#f4f1f2', fontSize:11, fontWeight:'800' },
  intelBody: { color:'#c5c0c7', fontSize:10, lineHeight:17, marginTop:5 },
  intelMeta: { color:'#89848d', fontSize:8, lineHeight:13, marginTop:4 },
  intelTag: { flexDirection:'row', alignItems:'center', gap:8, paddingVertical:7 },
  intelTagText: { color:'#eee9ec', fontSize:11, fontWeight:'700' },

});