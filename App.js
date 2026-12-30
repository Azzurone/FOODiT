import React, { useEffect, useState } from 'react';
import {
  View, Text as NativeText, StyleSheet, Pressable, ScrollView, Image,
  Platform, StatusBar, Alert, Linking
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

// iOS uses Apple's native San Francisco system typeface. Safari uses the same system stack.
const SYSTEM_FONT = Platform.select({
  ios: 'System',
  web: 'Montserrat, sans-serif',
  default: undefined,
});

function Text({ style, ...props }) {
  return <NativeText {...props} style={[SYSTEM_FONT ? { fontFamily: SYSTEM_FONT } : null, style]} />;
}

const ORANGE = '#ff6b2c';
const MUTED = '#96949a';
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const tabs = [
  { key: 'Home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'Scan', label: 'Scan', icon: 'scan-outline', activeIcon: 'scan' },
  { key: 'Saved', label: 'Saved', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  { key: 'Profile', label: 'Profile', icon: 'person-circle-outline', activeIcon: 'person-circle' },
];

function Brand() {
  return <Text accessibilityLabel="FOODDiT" style={styles.brand}>FOOD<Text style={styles.brandOrange}>DiT</Text></Text>;
}

function Eyebrow({ children, dot = false }) {
  return <View style={styles.eyebrowRow}>{dot && <View style={styles.eyebrowDot} />}<Text style={styles.eyebrow}>{children}</Text></View>;
}

function PrimaryButton({ title, icon, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
      <Ionicons name={icon} size={17} color="#190e09" />
      <Text style={styles.primaryButtonText}>{title}</Text>
    </Pressable>
  );
}

function HomeScreen({ onScan, onInsight }) {
  const insights = [
    { icon: 'flask-outline', title: 'Ingredients', detail: 'What each ingredient does.', body: 'Understand the role of each listed ingredient, distinguish common functions from evidence-backed claims, and flag information that cannot be verified from the label.' },
    { icon: 'chart-box-outline', title: 'Nutrition', detail: 'Make sense of the numbers.', body: 'Review the nutrition values printed on the package, their serving basis, and the nutrients that are actually declared.' },
    { icon: 'shield-check-outline', title: 'Allergens', detail: 'Spot declared allergen warnings.', body: 'Identify allergens declared on the package and highlight precautionary statements such as “may contain”. Always check the physical package before eating.' },
    { icon: 'clock-outline', title: 'Storage & dates', detail: 'Read storage and date guidance.', body: 'Extract storage instructions and date information printed on the package. FOODDiT will not invent a shelf life when the label does not provide one.' },
    { icon: 'text-search', title: 'Claims check', detail: 'Look beyond front-pack promises.', body: 'Separate marketing language from information that can be checked against the package or reliable external evidence.' },
    { icon: 'scan-text', title: 'Label clarity', detail: 'See what was and was not readable.', body: 'Review which details were clearly extracted, which need another photo, and which information is missing from the supplied images.' },
  ];
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.welcome}>
        <Eyebrow dot>FOOD INTELLIGENCE</Eyebrow>
        <Text style={styles.heroTitle}>Know what’s{ '\n' }<Text style={styles.orange}>really inside.</Text></Text>
        <Text style={styles.subtitle}>Every ingredient has a story. Know yours.</Text>
      </View>

      <Pressable onPress={onScan} accessibilityRole="button" style={({ pressed }) => [styles.scanHero, pressed && styles.pressed]}>
        <View style={styles.scanHeroCopy}>
          <Text style={styles.scanKicker}>YOUR NEXT SCAN STARTS HERE</Text>
          <Text style={styles.scanHeroTitle}>Take a closer{ '\n' }look at your food.</Text>
          <Text style={styles.scanAction}>Scan a label  ↗</Text>
        </View>
        <View style={styles.scanVisual}><Ionicons name="scan-outline" size={43} color={ORANGE} /></View>
      </Pressable>

      <View style={styles.sectionHeader}>
        <View><Eyebrow>WHAT FOODDiT LOOKS FOR</Eyebrow><Text style={styles.sectionTitle}>A deeper look at every label.</Text></View>
        <Ionicons name="sparkles-outline" size={20} color={ORANGE} />
      </View>
      <View style={styles.featureGrid}>
        {insights.map((item) => (
          <Pressable key={item.title} onPress={() => onInsight(item)} accessibilityRole="button" style={({ pressed }) => [styles.featureCard, pressed && styles.pressed]}>
            <View style={styles.featureIcon}><MaterialCommunityIcons name={item.icon} size={22} color={ORANGE} /></View>
            <Text style={styles.featureTitle}>{item.title}</Text>
            <Text style={styles.featureDetail}>{item.detail}</Text>
            <View style={styles.featureLink}><Text style={styles.featureLinkText}>Explore</Text><Ionicons name="arrow-forward" size={13} color={ORANGE} /></View>
          </Pressable>
        ))}
      </View>
      <View style={styles.sectionHeader}>
        <View><Eyebrow>FROM PHOTO TO UNDERSTANDING</Eyebrow><Text style={styles.sectionTitle}>Three simple steps.</Text></View>
      </View>
      <View style={styles.stepsCard}>
        <View style={styles.stepRow}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>01</Text></View><View style={styles.stepCopy}><Text style={styles.stepTitle}>Capture the package</Text><Text style={styles.stepDetail}>Photograph the ingredients, nutrition panel and relevant dates.</Text></View></View>
        <View style={styles.stepDivider} />
        <View style={styles.stepRow}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>02</Text></View><View style={styles.stepCopy}><Text style={styles.stepTitle}>Read the fine print</Text><Text style={styles.stepDetail}>FOODDiT extracts visible label information and marks uncertainty.</Text></View></View>
        <View style={styles.stepDivider} />
        <View style={styles.stepRow}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>03</Text></View><View style={styles.stepCopy}><Text style={styles.stepTitle}>Understand the details</Text><Text style={styles.stepDetail}>Get a structured breakdown with evidence and clear limitations.</Text></View></View>
      </View>
      <View style={styles.trustCard}>
        <Ionicons name="shield-checkmark-outline" size={20} color={ORANGE} />
        <View style={styles.trustCopy}><Text style={styles.trustTitle}>Clarity, not false certainty.</Text><Text style={styles.trustDetail}>Missing information stays missing. Unverified claims stay unverified. Always use the physical package for final safety checks.</Text></View>
      </View>
      <View style={styles.bottomNote}><Text style={styles.bottomNoteTitle}>Made for the labels you actually find.</Text><Text style={styles.bottomNoteText}>Local brands, imported products, unfamiliar ingredients and packaging from around the world. No product catalogue required to begin reading a label.</Text></View>
    </ScrollView>
  );
}

function InsightScreen({ item, onBack, onScan }) {
  const details = { [item.title]: item.body || 'FOODDiT will show what can be read from the supplied label and clearly mark anything that cannot be confirmed.' };
  return <ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={onBack} style={styles.backButton}><Ionicons name="arrow-back" size={17} color={ORANGE} /><Text style={styles.backText}>Back</Text></Pressable>
    <View style={styles.detailIcon}><MaterialCommunityIcons name={item.icon} size={26} color={ORANGE} /></View>
    <Eyebrow>FOODDiT INSIGHT</Eyebrow>
    <Text style={styles.heroTitle}>{item.title}</Text>
    <Text style={styles.detailBody}>{details[item.title]}</Text>
    <PrimaryButton title="Scan a food label" icon="scan-outline" onPress={onScan} />
  </ScrollView>;
}

function ScanScreen({ image, onChoose, onRemove, cameraError, analysisMessage, onAnalyse, isAnalysing, analysisResult }) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.pageHeading}>
        <Eyebrow>LABEL SCANNER</Eyebrow>
        <Text style={styles.heroTitle}>Let’s read{ '\n' }<Text style={styles.orange}>the fine print.</Text></Text>
        <Text style={styles.subtitle}>Photograph the ingredients list or nutrition panel on your package.</Text>
      </View>
      {!image ? (
        <Pressable onPress={onChoose} style={({ pressed }) => [styles.cameraPanel, pressed && styles.pressed]} accessibilityRole="button">
          <View style={styles.cameraRing}><Ionicons name="camera-outline" size={29} color={ORANGE} /></View>
          <Text style={styles.cameraTitle}>Add a label photo</Text>
          <Text style={styles.cameraSubtitle}>Use your camera or choose an existing image.</Text>
          <View style={styles.cameraButton}><Ionicons name="camera" size={17} color="#190e09" /><Text style={styles.cameraButtonText}>Open camera</Text></View>
          <Text style={styles.cameraHint}>You can add more sides after the first photo.</Text>
        </Pressable>
      ) : (
        <View style={styles.uploadCard}>
          <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
          <View style={styles.photoStatus}><View style={styles.statusDot} /><Text style={styles.photoStatusText}>PHOTO ADDED</Text></View>
          <View style={styles.uploadActions}>
            <PrimaryButton title={isAnalysing ? "Analysing…" : "Analyse label"} icon="sparkles" onPress={onAnalyse} />
            <Pressable onPress={onRemove} style={styles.removeButton}><Ionicons name="close" size={16} color="#aaa7ad" /><Text style={styles.removeText}>Remove</Text></Pressable>
          </View>
        </View>
      )}
      {cameraError ? <Text style={styles.cameraError}>{cameraError}</Text> : null}
      {analysisMessage ? <View style={styles.analysisNotice}><Ionicons name="information-circle-outline" size={19} color={ORANGE} /><View style={{ flex: 1 }}><Text style={styles.analysisNoticeTitle}>FOODDiT</Text><Text style={styles.analysisNoticeText}>{analysisMessage}</Text></View></View> : null}
      {isAnalysing ? <View style={styles.analysisNotice}><Text style={styles.analysisNoticeText}>Reading the package and preparing your report…</Text></View> : null}
      {analysisResult ? <View style={styles.reportCard}><Text style={styles.reportTitle}>{analysisResult.productName || 'Food label report'}</Text><Text style={styles.reportConfidence}>CONFIDENCE: {(analysisResult.extractionConfidence || 'unknown').toUpperCase()}</Text><Text style={styles.reportSummary}>{analysisResult.summary}</Text><Text style={styles.reportHeading}>INGREDIENTS</Text>{(analysisResult.ingredients || []).map((x, i) => <Text key={i} style={styles.reportLine}>• {x.name}: {x.purpose}</Text>)}<Text style={styles.reportHeading}>NUTRITION</Text>{(analysisResult.nutrition || []).map((x, i) => <Text key={i} style={styles.reportLine}>• {x.nutrient}: {x.value} {x.basis}</Text>)}<Text style={styles.reportHeading}>ALLERGENS</Text>{(analysisResult.allergens || []).map((x, i) => <Text key={i} style={styles.reportLine}>• {x}</Text>)}<Text style={styles.reportHeading}>PRECAUTIONARY STATEMENTS</Text>{(analysisResult.precautionaryStatements || []).map((x, i) => <Text key={i} style={styles.reportLine}>• {x}</Text>)}<Text style={styles.reportHeading}>STORAGE</Text><Text style={styles.reportLine}>{analysisResult.storageInstructions || 'Not clearly shown.'}</Text><Text style={styles.reportHeading}>DATE INFORMATION</Text>{(analysisResult.dateInformation || []).map((x, i) => <Text key={i} style={styles.reportLine}>• {x}</Text>)}<Text style={styles.reportHeading}>UNCLEAR OR MISSING</Text>{(analysisResult.unclearOrMissing || []).map((x, i) => <Text key={i} style={styles.reportLine}>• {x}</Text>)}<Text style={styles.reportSafety}>{analysisResult.safetyNote}</Text></View> : null}
      <View style={styles.guidance}><Ionicons name="information-circle-outline" size={17} color={ORANGE} /><Text style={styles.guidanceText}>Keep the full text in frame, avoid glare, and use good lighting. For a complete analysis, include the ingredients and nutrition panels.</Text></View>
      <View style={styles.privacy}><Ionicons name="shield-checkmark-outline" size={16} color="#77bd8d" /><Text style={styles.privacyText}>Your photo is sent to FOODDiT’s secure analysis service only when you tap Analyse label.</Text></View>
    </ScrollView>
  );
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
      }
    } catch (error) {
      setCameraError(Platform.OS === 'web'
        ? 'The browser could not open the camera picker. Try choosing a photo from your library.'
        : 'The camera could not be opened. Check camera permission and try again.');
    }
  }

  async function analyseLabel() {
    setAnalysisMessage('');
    setAnalysisResult(null);
    if (!imageBase64) { setAnalysisMessage('The image could not be prepared. Please select it again.'); return; }
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) { setAnalysisMessage('The AI backend code is ready, but its Supabase project URL and public key still need configuration.'); return; }
    setIsAnalysing(true);
    try {
      const endpoint = SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/analyze-label';
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY }, body: JSON.stringify({ imageBase64, mimeType: imageMimeType }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'The analysis service returned an error.');
      setAnalysisResult(payload.result);
    } catch (error) { setAnalysisMessage(error.message || 'Could not connect to FOODDiT analysis.'); }
    finally { setIsAnalysing(false); }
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
        <Pressable onPress={() => setActiveTab('Home')} accessibilityRole="button" accessibilityLabel="FOODDiT home"><Brand /></Pressable>
        <Pressable onPress={() => setActiveTab('Profile')} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Profile"><Ionicons name="person-outline" size={18} color="#c9c7c5" /></Pressable>
      </View>
      <View style={styles.screen}>
        {activeTab === 'Home' && !selectedInsight && <HomeScreen onScan={() => setActiveTab('Scan')} onInsight={setSelectedInsight} />}
        {activeTab === 'Home' && selectedInsight && <InsightScreen item={selectedInsight} onBack={() => setSelectedInsight(null)} onScan={() => { setSelectedInsight(null); setActiveTab('Scan'); }} />}
        {activeTab === 'Scan' && <ScanScreen image={image} onChoose={openPhotoOptions} onRemove={() => { setImage(null); setImageBase64(null); setAnalysisMessage(''); setAnalysisResult(null); }} cameraError={cameraError} analysisMessage={analysisMessage} onAnalyse={analyseLabel} isAnalysing={isAnalysing} analysisResult={analysisResult} />}
        {(activeTab === 'Saved' || activeTab === 'Profile') && <PlaceholderScreen type={activeTab} onScan={() => setActiveTab('Scan')} />}
      </View>
      <View style={styles.tabBar}>
        {tabs.map(tab => {
          const active = activeTab === tab.key;
          return (
            <Pressable key={tab.key} onPress={() => setActiveTab(tab.key)} style={styles.tabItem} accessibilityRole="tab" accessibilityState={{ selected: active }}>
              <Ionicons name={active ? tab.activeIcon : tab.icon} size={21} color={active ? ORANGE : '#77747c'} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const ANDROID_APK_URL = 'https://github.com/Azzurone/FOODiT/releases/latest/download/FOODDiT.apk';

function AndroidDownloadGate() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#09090a" />
      <View style={styles.androidGate}>
        <Brand />
        <View style={styles.androidGateIcon}><Ionicons name="phone-portrait-outline" size={34} color={ORANGE} /></View>
        <Eyebrow dot>ANDROID VERSION</Eyebrow>
        <Text style={styles.androidGateTitle}>FOODDiT belongs on your home screen.</Text>
        <Text style={styles.androidGateBody}>The web version is unavailable on Android. Install the official FOODDiT Android app using the APK below.</Text>
        <Pressable accessibilityRole="button" onPress={() => Linking.openURL(ANDROID_APK_URL)} style={({ pressed }) => [styles.androidGateButton, pressed && styles.pressed]}>
          <Ionicons name="download-outline" size={19} color="#190e09" />
          <Text style={styles.androidGateButtonText}>Download Android APK</Text>
        </Pressable>
        <Text style={styles.androidGateFootnote}>Only install FOODDiT from its official GitHub release.</Text>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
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

  const isAndroidBrowser = Platform.OS === 'web' && typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  if (isAndroidBrowser) return <SafeAreaProvider><AndroidDownloadGate /></SafeAreaProvider>;
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  androidGate: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30, backgroundColor: '#09090a' },
  androidGateIcon: { width: 76, height: 76, borderRadius: 24, marginTop: 54, marginBottom: 28, backgroundColor: '#24130d', borderWidth: 1, borderColor: '#62301e', alignItems: 'center', justifyContent: 'center' },
  androidGateTitle: { color: '#f6f5f3', fontSize: 35, lineHeight: 40, letterSpacing: -1.8, fontWeight: '800', textAlign: 'center', marginTop: 18, marginBottom: 12 },
  androidGateBody: { color: '#a19fa4', fontSize: 14, lineHeight: 22, textAlign: 'center', maxWidth: 330 },
  androidGateButton: { minHeight: 52, paddingHorizontal: 22, paddingVertical: 14, borderRadius: 14, backgroundColor: ORANGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 28, width: '100%', maxWidth: 330 },
  androidGateButtonText: { color: '#190e09', fontSize: 13, fontWeight: '800' },
  androidGateFootnote: { color: '#77747b', fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 16 },
  safeArea: { flex: 1, backgroundColor: '#09090a' },
  screen: { flex: 1 },
  header: { height: 59, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.07)', backgroundColor: '#101012' },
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
  scanHero: { minHeight: 207, padding: 22, borderRadius: 22, borderWidth: 1, borderColor: '#62301e', backgroundColor: '#24130d', flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  scanHeroCopy: { zIndex: 1, flex: 1 },
  scanKicker: { color: '#c5a393', fontSize: 8, letterSpacing: 1.05, fontWeight: '800' },
  scanHeroTitle: { color: '#f8f5f2', marginTop: 13, fontSize: 23, lineHeight: 28, letterSpacing: -0.8, fontWeight: '800' },
  scanAction: { color: ORANGE, marginTop: 17, fontSize: 11, fontWeight: '800' },
  scanVisual: { width: 100, height: 100, borderRadius: 26, borderWidth: 1, borderColor: 'rgba(255,107,44,0.25)', backgroundColor: '#3a1b10', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }] },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 16 },
  backText: { color: ORANGE, fontSize: 12, fontWeight: '800' },
  detailIcon: { width: 62, height: 62, borderRadius: 17, marginTop: 30, marginBottom: 22, backgroundColor: '#382016', alignItems: 'center', justifyContent: 'center' },
  detailBody: { color: '#c1bec3', fontSize: 14, lineHeight: 23, marginTop: 4, marginBottom: 25 },
  sectionHeader: { marginTop: 34, marginBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: '#f5f3f1', marginTop: 7, fontSize: 22, fontWeight: '800', letterSpacing: -0.8 },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 11 },
  featureCard: { width: '48%', minHeight: 160, padding: 14, borderRadius: 17, borderWidth: 1, borderColor: '#62301e', backgroundColor: '#24130d' },
  featureIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#3a1b10', alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  featureTitle: { color: '#f2f0ee', fontSize: 13, fontWeight: '800' },
  featureDetail: { color: MUTED, fontSize: 10, lineHeight: 15, marginTop: 5, minHeight: 31 },
  featureLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  featureLinkText: { color: ORANGE, fontSize: 10, fontWeight: '800' },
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
});