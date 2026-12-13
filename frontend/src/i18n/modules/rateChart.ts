import type { Language } from '../translations';

export interface RateChartTranslations {
  title: string;
  subtitle: string;
  excelTemplate: string;
  excelTemplateTitle: string;
  createRateChart: string;
  searchPlaceholder: string;
  allMilkTypes: string;
  cowMilk: string;
  buffaloMilk: string;
  allMethods: string;
  baseDifferential: string;
  fatSnfTableExcel: string;
  fatSnfTable: string;
  allStatuses: string;
  statusActive: string;
  statusDraft: string;
  statusInactive: string;
  statusArchived: string;
  failedLoad: string;
  loadingCharts: string;
  noChartsFound: string;
  noChartsHint: string;
  chartName: string;
  milkType: string;
  method: string;
  status: string;
  effectivePeriod: string;
  rateSummary: string;
  actions: string;
  ongoing: string;
  chartsCountSuffix: string;
  previewRate: string;
  viewHistory: string;
  activateChart: string;
  deactivateChart: string;
  deleteDraft: string;
  confirmDeactivate: string;
  confirmDelete: string;
  activatedSuccess: string;
  replacedSuccess: string;
  deactivatedSuccess: string;
  deletedSuccess: string;
  matrixImportedSuccess: string;
  createTitle: string;
  chartNameLabel: string;
  chartNamePlaceholder: string;
  effectiveFrom: string;
  effectiveTo: string;
  calculationMethod: string;
  baseRateLabel: string;
  baseFatLabel: string;
  baseSnfLabel: string;
  fatStepUp: string;
  fatStepDown: string;
  snfStepUp: string;
  snfStepDown: string;
  stepSize: string;
  uploadExcelMatrix: string;
  saveDraft: string;
  creating: string;
  previewTitle: string;
  testFat: string;
  testSnf: string;
  calculatedRate: string;
  perLitre: string;
  historyTitle: string;
  noHistoryFound: string;
  conflictTitle: string;
  conflictMessage: string;
  replaceAndActivate: string;
  importMatrixTitle: string;
  selectExcelFile: string;
  validateAndImport: string;
  createSubtitle: string;
  baseDifferentialDesc: string;
  fatSnfTableDesc: string;
  differentialConfigTitle: string;
  differentialConfigDesc: string;
  differentialConfigFatOnlyDesc: string;
  fatDiffLabel: string;
  snfDiffLabel: string;
  unitStep: string;
  qualityBoundaryLimits: string;
  minFat: string;
  maxFat: string;
  minSnf: string;
  maxSnf: string;
  createDraftChart: string;
  uploadAndValidateExcel: string;
  savingDraft: string;
  parsingValidating: string;
  downloadTemplate: string;
  chooseExcelFile: string;
}

export const rateChartTranslations: Record<Language, RateChartTranslations> = {
  en: {
    title: 'Rate Chart Management',
    subtitle: 'Create, preview, and activate milk rate charts using FAT/SNF Excel tables or Base + Differential formulas.',
    excelTemplate: 'Excel Template',
    excelTemplateTitle: 'Download blank Excel Matrix Template',
    createRateChart: 'Create Rate Chart',
    searchPlaceholder: 'Search chart name...',
    allMilkTypes: 'All Milk Types',
    cowMilk: 'Cow Milk',
    buffaloMilk: 'Buffalo Milk',
    allMethods: 'All Calculation Methods',
    baseDifferential: 'Base + Differential',
    fatSnfTableExcel: 'FAT/SNF Table (Excel)',
    fatSnfTable: 'FAT/SNF Table',
    allStatuses: 'All Statuses',
    statusActive: 'Active',
    statusDraft: 'Draft',
    statusInactive: 'Inactive',
    statusArchived: 'Archived',
    failedLoad: 'Failed to load rate charts:',
    loadingCharts: 'Loading rate charts...',
    noChartsFound: 'No Rate Charts Found',
    noChartsHint: 'Click "Create Rate Chart" above to set up your first milk pricing chart.',
    chartName: 'Chart Name',
    milkType: 'Milk Type',
    method: 'Method',
    status: 'Status',
    effectivePeriod: 'Effective Period',
    rateSummary: 'Rate Summary',
    actions: 'Actions',
    ongoing: 'Ongoing',
    chartsCountSuffix: 'charts',
    previewRate: 'Preview Rate',
    viewHistory: 'Audit History',
    activateChart: 'Activate Chart',
    deactivateChart: 'Deactivate Chart',
    deleteDraft: 'Delete Draft',
    confirmDeactivate: 'Are you sure you want to deactivate this rate chart?',
    confirmDelete: 'Are you sure you want to permanently delete this draft chart?',
    activatedSuccess: 'Rate chart activated successfully!',
    replacedSuccess: 'Previous active chart shortened and new chart activated successfully!',
    deactivatedSuccess: 'Rate chart deactivated.',
    deletedSuccess: 'Draft chart deleted.',
    matrixImportedSuccess: 'Excel Rate Matrix imported successfully.',
    createTitle: 'Create New Rate Chart',
    chartNameLabel: 'Chart Name',
    chartNamePlaceholder: 'e.g. Cow Milk Winter Rate 2026',
    effectiveFrom: 'Effective From',
    effectiveTo: 'Effective To (Optional)',
    calculationMethod: 'Calculation Method',
    baseRateLabel: 'Base Rate (₹/L)',
    baseFatLabel: 'Base FAT (%)',
    baseSnfLabel: 'Base SNF (%)',
    fatStepUp: 'FAT Step Up (+₹)',
    fatStepDown: 'FAT Step Down (-₹)',
    snfStepUp: 'SNF Step Up (+₹)',
    snfStepDown: 'SNF Step Down (-₹)',
    stepSize: 'Step Size',
    uploadExcelMatrix: 'Upload Excel Matrix',
    saveDraft: 'Save Draft Chart',
    creating: 'Creating...',
    previewTitle: 'Rate Calculator Preview',
    testFat: 'Test FAT %',
    testSnf: 'Test SNF %',
    calculatedRate: 'Calculated Rate',
    perLitre: '/ Litre',
    historyTitle: 'Rate Chart Audit History',
    noHistoryFound: 'No audit history recorded for this chart.',
    conflictTitle: 'Active Rate Chart Conflict',
    conflictMessage: 'An active rate chart already overlaps this effective period.',
    replaceAndActivate: 'Shorten Previous & Activate',
    importMatrixTitle: 'Import FAT/SNF Excel Matrix',
    selectExcelFile: 'Select Excel (.xlsx / .xls) file',
    validateAndImport: 'Validate & Import Matrix',
    createSubtitle: 'Set milk type, calculation method, and effective dates',
    baseDifferentialDesc: 'Calculated dynamically from Base FAT/SNF standards and step increments.',
    fatSnfTableDesc: 'Download Excel template, fill FAT × SNF rates, and upload spreadsheet.',
    differentialConfigTitle: 'Base Differential Configuration',
    differentialConfigDesc: 'Rate increases/decreases dynamically from the Base Standard for each 0.1 FAT/SNF step.',
    differentialConfigFatOnlyDesc: 'Rate increases/decreases dynamically from the Base Standard for each 0.1 FAT step.',
    fatDiffLabel: 'FAT Diff (₹ / 0.1 FAT)',
    snfDiffLabel: 'SNF Diff (₹ / 0.1 SNF)',
    unitStep: 'Unit Step',
    qualityBoundaryLimits: 'Quality Boundary Limits (Clamps)',
    minFat: 'Min FAT (%)',
    maxFat: 'Max FAT (%)',
    minSnf: 'Min SNF (%)',
    maxSnf: 'Max SNF (%)',
    createDraftChart: 'Create Draft Chart',
    uploadAndValidateExcel: 'Upload & Validate Excel',
    savingDraft: 'Saving Draft...',
    parsingValidating: 'Parsing & Validating...',
    downloadTemplate: 'Download Template',
    chooseExcelFile: 'Choose Excel File',
  },
  hi: {
    title: 'रेट चार्ट प्रबंधन',
    subtitle: 'FAT/SNF एक्सेल टेबल या बेस + डिफरेंशियल फॉर्मूला का उपयोग करके दूध दर चार्ट बनाएं, प्रीव्यू करें और सक्रिय करें।',
    excelTemplate: 'एक्सेल टेम्पलेट',
    excelTemplateTitle: 'खाली एक्सेल मैट्रिक्स टेम्पलेट डाउनलोड करें',
    createRateChart: 'रेट चार्ट बनाएं',
    searchPlaceholder: 'चार्ट नाम खोजें...',
    allMilkTypes: 'सभी दूध प्रकार',
    cowMilk: 'गाय का दूध',
    buffaloMilk: 'भैंस का दूध',
    allMethods: 'सभी गणना विधियाँ',
    baseDifferential: 'बेस + डिफरेंशियल',
    fatSnfTableExcel: 'FAT/SNF टेबल (एक्सेल)',
    fatSnfTable: 'FAT/SNF टेबल',
    allStatuses: 'सभी स्थितियाँ',
    statusActive: 'सक्रिय',
    statusDraft: 'ड्राफ्ट',
    statusInactive: 'निष्क्रिय',
    statusArchived: 'संग्रहीत',
    failedLoad: 'रेट चार्ट लोड करने में विफल:',
    loadingCharts: 'रेट चार्ट लोड हो रहे हैं...',
    noChartsFound: 'कोई रेट चार्ट नहीं मिला',
    noChartsHint: 'अपना पहला दूध मूल्य चार्ट सेट करने के लिए ऊपर "रेट चार्ट बनाएं" पर क्लिक करें।',
    chartName: 'चार्ट का नाम',
    milkType: 'दूध प्रकार',
    method: 'विधि',
    status: 'स्थिति',
    effectivePeriod: 'प्रभावी अवधि',
    rateSummary: 'दर सारांश',
    actions: 'कार्रवाई',
    ongoing: 'जारी',
    chartsCountSuffix: 'चार्ट',
    previewRate: 'दर प्रीव्यू देखें',
    viewHistory: 'ऑडिट इतिहास',
    activateChart: 'चार्ट सक्रिय करें',
    deactivateChart: 'चार्ट निष्क्रिय करें',
    deleteDraft: 'ड्राफ्ट हटाएं',
    confirmDeactivate: 'क्या आप वाकई इस रेट चार्ट को निष्क्रिय करना चाहते हैं?',
    confirmDelete: 'क्या आप वाकई इस ड्राफ्ट चार्ट को स्थायी रूप से हटाना चाहते हैं?',
    activatedSuccess: 'रेट चार्ट सफलतापूर्वक सक्रिय हो गया!',
    replacedSuccess: 'पिछला सक्रिय चार्ट समाप्त कर नया चार्ट सफलतापूर्वक सक्रिय किया गया!',
    deactivatedSuccess: 'रेट चार्ट निष्क्रिय किया गया।',
    deletedSuccess: 'ड्राफ्ट चार्ट हटाया गया।',
    matrixImportedSuccess: 'एक्सेल रेट मैट्रिक्स सफलतापूर्वक इम्पोर्ट हो गया।',
    createTitle: 'नया रेट चार्ट बनाएं',
    chartNameLabel: 'चार्ट का नाम',
    chartNamePlaceholder: 'जैसे गाय दूध शीतकालीन दर 2026',
    effectiveFrom: 'प्रभावी तिथि से',
    effectiveTo: 'प्रभावी तिथि तक (वैकल्पिक)',
    calculationMethod: 'गणना विधि',
    baseRateLabel: 'बेस दर (₹/ली)',
    baseFatLabel: 'बेस FAT (%)',
    baseSnfLabel: 'बेस SNF (%)',
    fatStepUp: 'FAT वृद्धि (+₹)',
    fatStepDown: 'FAT कमी (-₹)',
    snfStepUp: 'SNF वृद्धि (+₹)',
    snfStepDown: 'SNF कमी (-₹)',
    stepSize: 'स्टेप आकार',
    uploadExcelMatrix: 'एक्सेल मैट्रिक्स अपलोड करें',
    saveDraft: 'ड्राफ्ट चार्ट सहेजें',
    creating: 'बन रहा है...',
    previewTitle: 'दर कैलकुलेटर प्रीव्यू',
    testFat: 'टेस्ट FAT %',
    testSnf: 'टेस्ट SNF %',
    calculatedRate: 'गणना की गई दर',
    perLitre: '/ लीटर',
    historyTitle: 'रेट चार्ट ऑडिट इतिहास',
    noHistoryFound: 'इस चार्ट के लिए कोई ऑडिट इतिहास दर्ज नहीं है।',
    conflictTitle: 'सक्रिय रेट चार्ट टकराव',
    conflictMessage: 'इस प्रभावी अवधि के लिए पहले से एक सक्रिय रेट चार्ट मौजूद है।',
    replaceAndActivate: 'पिछला समाप्त करें और सक्रिय करें',
    importMatrixTitle: 'FAT/SNF एक्सेल मैट्रिक्स इम्पोर्ट करें',
    selectExcelFile: 'एक्सेल (.xlsx / .xls) फ़ाइल चुनें',
    validateAndImport: 'सत्यापित करें और इम्पोर्ट करें',
    createSubtitle: 'दूध प्रकार, गणना पद्धति और प्रभावी तिथियाँ चुनें',
    baseDifferentialDesc: 'बेस FAT/SNF मानकों और स्टेप वृद्धि से स्वचालित गणना।',
    fatSnfTableDesc: 'एक्सेल टेम्पलेट डाउनलोड करें, FAT × SNF दरें भरें और अपलोड करें।',
    differentialConfigTitle: 'बेस डिफरेंशियल कॉन्फ़िगरेशन',
    differentialConfigDesc: 'प्रत्येक 0.1 FAT/SNF स्टेप के लिए बेस मानक से दर घटती/बढ़ती है।',
    differentialConfigFatOnlyDesc: 'प्रत्येक 0.1 FAT स्टेप के लिए बेस मानक से दर घटती/बढ़ती है।',
    fatDiffLabel: 'FAT अंतर (₹ / 0.1 FAT)',
    snfDiffLabel: 'SNF अंतर (₹ / 0.1 SNF)',
    unitStep: 'यूनिट स्टेप',
    qualityBoundaryLimits: 'गुणवत्ता सीमाएँ (Clamps)',
    minFat: 'न्यूनतम FAT (%)',
    maxFat: 'अधिकतम FAT (%)',
    minSnf: 'न्यूनतम SNF (%)',
    maxSnf: 'अधिकतम SNF (%)',
    createDraftChart: 'ड्राफ्ट चार्ट बनाएं',
    uploadAndValidateExcel: 'एक्सेल अपलोड और जाँचें',
    savingDraft: 'ड्राफ्ट सहेजा जा रहा है...',
    parsingValidating: 'जाँच हो रही है...',
    downloadTemplate: 'टेम्पलेट डाउनलोड करें',
    chooseExcelFile: 'एक्सेल फ़ाइल चुनें',
  },
  mr: {
    title: 'दर पत्रक व्यवस्थापन',
    subtitle: 'FAT/SNF एक्सेल तक्ता किंवा बेस + डिफरेंशियल सूत्र वापरून दूध दर पत्रके तयार करा, तपासा आणि सक्रिय करा.',
    excelTemplate: 'एक्सेल टेम्पलेट',
    excelTemplateTitle: 'रिकामे एक्सेल मॅट्रिक्स टेम्पलेट डाउनलोड करा',
    createRateChart: 'दर पत्रक तयार करा',
    searchPlaceholder: 'दर पत्रकाचे नाव शोधा...',
    allMilkTypes: 'सर्व दूध प्रकार',
    cowMilk: 'गाय दूध',
    buffaloMilk: 'म्हैस दूध',
    allMethods: 'सर्व गणना पद्धती',
    baseDifferential: 'बेस + डिफरेंशियल',
    fatSnfTableExcel: 'FAT/SNF तक्ता (एक्सेल)',
    fatSnfTable: 'FAT/SNF तक्ता',
    allStatuses: 'सर्व स्थिती',
    statusActive: 'सक्रिय',
    statusDraft: 'मसुदा (Draft)',
    statusInactive: 'निष्क्रिय',
    statusArchived: 'संग्रहित',
    failedLoad: 'दर पत्रके लोड करण्यात अयशस्वी:',
    loadingCharts: 'दर पत्रके लोड होत आहेत...',
    noChartsFound: 'कोणतेही दर पत्रक आढळले नाही',
    noChartsHint: 'तुमचे पहिले दूध दर पत्रक तयार करण्यासाठी वर "दर पत्रक तयार करा" वर क्लिक करा.',
    chartName: 'दर पत्रक नाव',
    milkType: 'दूध प्रकार',
    method: 'पद्धत',
    status: 'स्थिती',
    effectivePeriod: 'प्रभावी कालावधी',
    rateSummary: 'दर सारांश',
    actions: 'कृती',
    ongoing: 'सुरू',
    chartsCountSuffix: 'दर पत्रके',
    previewRate: 'दर तपासा',
    viewHistory: 'ऑडिट इतिहास',
    activateChart: 'दर पत्रक सक्रिय करा',
    deactivateChart: 'दर पत्रक निष्क्रिय करा',
    deleteDraft: 'मसुदा हटवा',
    confirmDeactivate: 'तुम्हाला हे दर पत्रक निष्क्रिय करायचे आहे का?',
    confirmDelete: 'तुम्हाला हा मसुदा कायमचा हटवायचा आहे का?',
    activatedSuccess: 'दर पत्रक यशस्वीरित्या सक्रिय झाले!',
    replacedSuccess: 'मागील सक्रिय दर पत्रक बंद करून नवीन दर पत्रक सक्रिय केले!',
    deactivatedSuccess: 'दर पत्रक निष्क्रिय केले.',
    deletedSuccess: 'मसुदा दर पत्रक हटवले.',
    matrixImportedSuccess: 'एक्सेल दर मॅट्रिक्स यशस्वीरित्या इम्पोर्ट झाले.',
    createTitle: 'नवीन दर पत्रक तयार करा',
    chartNameLabel: 'दर पत्रकाचे नाव',
    chartNamePlaceholder: 'उदा. गाय दूध हिवाळी दर २०२६',
    effectiveFrom: 'प्रभावी दिनांक पासून',
    effectiveTo: 'प्रभावी दिनांक पर्यंत (ऐच्छिक)',
    calculationMethod: 'गणना पद्धत',
    baseRateLabel: 'बेस दर (₹/लि)',
    baseFatLabel: 'बेस FAT (%)',
    baseSnfLabel: 'बेस SNF (%)',
    fatStepUp: 'FAT वाढ (+₹)',
    fatStepDown: 'FAT घट (-₹)',
    snfStepUp: 'SNF वाढ (+₹)',
    snfStepDown: 'SNF घट (-₹)',
    stepSize: 'स्टेप माप',
    uploadExcelMatrix: 'एक्सेल मॅट्रिक्स अपलोड करा',
    saveDraft: 'मसुदा जतन करा',
    creating: 'तयार होत आहे...',
    previewTitle: 'दर कॅल्क्युलेटर प्रीव्ह्यू',
    testFat: 'तपासणी FAT %',
    testSnf: 'तपासणी SNF %',
    calculatedRate: 'गणना केलेला दर',
    perLitre: '/ लिटर',
    historyTitle: 'दर पत्रक ऑडिट इतिहास',
    noHistoryFound: 'या दर पत्रकासाठी कोणताही ऑडिट इतिहास नाही.',
    conflictTitle: 'सक्रिय दर पत्रक अडचण',
    conflictMessage: 'या कालावधीसाठी आधीपासूनच एक सक्रिय दर पत्रक अस्तित्वात आहे.',
    replaceAndActivate: 'मागील बंद करा आणि सक्रिय करा',
    importMatrixTitle: 'FAT/SNF एक्सेल मॅट्रिक्स इम्पोर्ट करा',
    selectExcelFile: 'एक्सेल (.xlsx / .xls) फाइल निवडा',
    validateAndImport: 'तपासा आणि इम्पोर्ट करा',
    createSubtitle: 'दूध प्रकार, गणना पद्धत आणि प्रभावी दिनांक निवडा',
    baseDifferentialDesc: 'बेस FAT/SNF मानके आणि स्टेप वाढीनुसार आपोआप दर मोजला जातो.',
    fatSnfTableDesc: 'एक्सेल टेम्पलेट डाउनलोड करा, FAT × SNF दर भरा आणि फाइल अपलोड करा.',
    differentialConfigTitle: 'बेस डिफरेंशियल रचना',
    differentialConfigDesc: 'प्रत्येक 0.1 FAT/SNF स्टेपनुसार बेस मानकावरून दर कमी/जास्त होतो.',
    differentialConfigFatOnlyDesc: 'प्रत्येक 0.1 FAT स्टेपनुसार बेस मानकावरून दर कमी/जास्त होतो.',
    fatDiffLabel: 'FAT फरक (₹ / 0.1 FAT)',
    snfDiffLabel: 'SNF फरक (₹ / 0.1 SNF)',
    unitStep: 'युनिट स्टेप',
    qualityBoundaryLimits: 'गुणवत्ता मर्यादा (Clamps)',
    minFat: 'किमान FAT (%)',
    maxFat: 'कमाल FAT (%)',
    minSnf: 'किमान SNF (%)',
    maxSnf: 'कमाल SNF (%)',
    createDraftChart: 'मसुदा दर पत्रक तयार करा',
    uploadAndValidateExcel: 'एक्सेल अपलोड आणि तपासा',
    savingDraft: 'मसुदा जतन होत आहे...',
    parsingValidating: 'तपासणी सुरू आहे...',
    downloadTemplate: 'टेम्पलेट डाउनलोड करा',
    chooseExcelFile: 'एक्सेल फाइल निवडा',
  },
};

