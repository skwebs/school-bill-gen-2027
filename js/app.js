(() => {
  const DEFAULT_LOGO = "./assets/icons/icon-512.webp";
  const SCHOOL_STORAGE_KEY = "nps-demand-bill-school-details-v1";
  const DEFAULT_SCHOOL_DETAILS = {
    name: "Demo School",
    address: "Sample Address, City",
    email: "school@example.com",
    website: "www.example.com",
    logo: "",
    stretchName: true,
    nameColor: "#c21807",
    nameFontFamily: "Archivo",
    nameFontWeight: "700"
  };
  function loadSchoolDetails() {
    try {
      const saved = JSON.parse(localStorage.getItem(SCHOOL_STORAGE_KEY) || "null");
      return { ...DEFAULT_SCHOOL_DETAILS, ...(saved && typeof saved === "object" ? saved : {}) };
    } catch (_) {
      return { ...DEFAULT_SCHOOL_DETAILS };
    }
  }
  let schoolDetails = loadSchoolDetails();
  const UPI_SETTINGS_KEY = "school-demand-bill-upi-settings-v1";
  const DEFAULT_UPI_SETTINGS = {
    enabled: false, payloadMode: "custom", customContent: "", upiId: "", payeeName: "", qrSize: "medium",
    includeAmount: false, includePayee: false, includeReference: false,
    includeStudent: false, includeRoll: false, includeMonth: false,
    merchantCode: "", mode: "", purpose: "", refUrl: "", extraMeta: "",
    showLabel: false, labelMode: "none", labelText: "Scan to Pay", currency: "INR", importedParams: []
  };
  let upiSettings = (() => {
    try {
      const stored = JSON.parse(localStorage.getItem(UPI_SETTINGS_KEY) || "{}");
      return { ...DEFAULT_UPI_SETTINGS, ...(stored && typeof stored === "object" ? stored : {}) };
    } catch (_) { return { ...DEFAULT_UPI_SETTINGS }; }
  })();
  function persistUpiSettings() {
    upiSettings = {
      enabled: $("enableUpiQr").checked,
      payloadMode: $("upiPayloadMode").value === "custom" ? "custom" : "generated",
      customContent: $("upiImportPayload").value.trim(),
      upiId: $("upiIdInput").value.trim(),
      payeeName: $("upiPayeeInput").value.trim(),
      qrSize: $("upiQrSize").value,
      includeAmount: $("upiIncludeAmount").checked,
      includePayee: $("upiIncludePayee").checked,
      includeReference: $("upiIncludeReference").checked,
      includeStudent: $("upiIncludeStudent").checked,
      includeRoll: $("upiIncludeRoll").checked,
      includeMonth: $("upiIncludeMonth").checked,
      merchantCode: $("upiMerchantCode").value.trim(),
      mode: $("upiMode").value.trim(),
      purpose: $("upiPurpose").value.trim(),
      refUrl: $("upiRefUrl").value.trim(),
      extraMeta: $("upiExtraMeta").value.trim(),
      showLabel: $("upiLabelMode").value !== "none",
      labelMode: $("upiLabelMode").value,
      labelText: $("upiQrLabel").value.trim() || "Scan to Pay"
    };
    try { localStorage.setItem(UPI_SETTINGS_KEY, JSON.stringify(upiSettings)); }
    catch (_) { $("status").textContent = "UPI settings could not be saved in browser storage."; }
    render();
  }
  function hydrateUpiSettings() {
    $("enableUpiQr").checked = Boolean(upiSettings.enabled);
    $("upiPayloadMode").value = upiSettings.payloadMode === "custom" ? "custom" : "generated";
    $("upiImportPayload").value = upiSettings.customContent || "";
    $("upiLabelMode").value = ["vpa","custom","none","amount"].includes(upiSettings.labelMode) ? upiSettings.labelMode : (upiSettings.showLabel ? "custom" : "none");
    $("upiQrLabel").value = upiSettings.labelText || "Scan to Pay";
    updateUpiPayloadModeUI();
    $("upiIdInput").value = upiSettings.upiId || "";
    $("upiPayeeInput").value = upiSettings.payeeName || "";
    $("upiQrSize").value = ["small", "medium", "large", "extra-large"].includes(upiSettings.qrSize) ? upiSettings.qrSize : "medium";
    $("upiIncludeAmount").checked = upiSettings.includeAmount === true;
    $("upiIncludePayee").checked = upiSettings.includePayee === true;
    $("upiIncludeReference").checked = upiSettings.includeReference === true;
    $("upiIncludeStudent").checked = upiSettings.includeStudent === true;
    $("upiIncludeRoll").checked = upiSettings.includeRoll === true;
    $("upiIncludeMonth").checked = upiSettings.includeMonth === true;
    $("upiMerchantCode").value = upiSettings.merchantCode || "";
    $("upiMode").value = upiSettings.mode || "";
    $("upiPurpose").value = upiSettings.purpose || "";
    $("upiRefUrl").value = upiSettings.refUrl || "";
    $("upiExtraMeta").value = upiSettings.extraMeta || "";
    updateUpiVpaHint();
    updateUpiLabelModeUI();
  }
  function updateUpiPayloadModeUI() {
    const singleQrMode = $("upiPayloadMode").value === "custom";
    $("upiGeneratedSettings").hidden = singleQrMode;
    $("upiCustomSettings").hidden = !singleQrMode;
    updateUpiLabelModeUI();
  }
  function updateUpiLabelModeUI() {
    const option = $("upiLabelMode").querySelector('option[value="amount"]');
    if (option) option.hidden = $("upiPayloadMode").value !== "generated";
    if ($("upiPayloadMode").value !== "generated" && $("upiLabelMode").value === "amount") $("upiLabelMode").value = "vpa";
    $("upiQrLabel").disabled = $("upiLabelMode").value !== "custom";
    $("upiQrCaptionField").hidden = $("upiLabelMode").value !== "custom";
  }

  function applyImportedUpiPayload() {
    const raw = $("upiImportPayload").value.trim();
    if (!raw) return;
    if (!/^upi:\/\/pay(?:\?|$)/i.test(raw)) { $("upiImportStatus").textContent = "Saved as static QR content; Dynamic mode requires a UPI payment URI."; upiSettings.customContent = raw; persistUpiSettings(); return; }
    let parsed; try { parsed = new URL(raw); } catch (_) { $("upiImportStatus").textContent = "Invalid UPI payment string."; return; }
    const p = parsed.searchParams, vpa = p.get("pa") || "";
    if (!isValidUpiVpa(vpa)) { $("upiImportStatus").textContent = "VPA (pa) is missing or invalid."; return; }
    [["upiIdInput",vpa],["upiPayeeInput",p.get("pn")],["upiMerchantCode",p.get("mc")],["upiMode",p.get("mode")],["upiPurpose",p.get("purpose")],["upiRefUrl",p.get("url") || p.get("refUrl")],["upiExtraMeta",p.get("x_meta")]].forEach(([id,value]) => { if (value) $(id).value = value; });
    upiSettings.currency = p.get("cu") || "INR";
    upiSettings.importedParams = Array.from(p.entries()).filter(([key]) => !["pa","pn","mc","mode","purpose","url","refUrl","x_meta","cu","am","tn","tr"].includes(key));
    $("upiIncludePayee").checked = Boolean(p.get("pn")); $("upiIncludeAmount").checked = true;
    $("upiImportStatus").textContent = "UPI details detected and imported. Static keeps the original string; Dynamic uses the imported settings.";
    upiSettings.customContent = raw; persistUpiSettings(); updateUpiVpaHint();
  }

  function isValidUpiVpa(value) {
    const vpa = String(value || "").trim();
    if (vpa.length < 5 || vpa.length > 100 || /\s/.test(vpa)) return false;
    const parts = vpa.split("@");
    if (parts.length !== 2) return false;
    const [handle, provider] = parts;
    return /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(handle)
      && !handle.includes("..") && !handle.endsWith(".")
      && /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,61}[A-Za-z0-9])?$/.test(provider)
      && !provider.includes("..") && !provider.includes(".-") && !provider.includes("-.");
  }
  function updateUpiVpaHint() {
    const input = $("upiIdInput");
    const hint = $("upiVpaHint");
    if (!input || !hint) return;
    const value = input.value.trim();
    const valid = !value || isValidUpiVpa(value);
    input.setAttribute("aria-invalid", String(!valid));
    hint.textContent = !value
      ? "Example format: schoolfees@okaxis. This is demonstration data; enter the school's bank-verified UPI ID to receive payments."
      : valid
        ? "UPI ID format looks valid. Confirm it with the receiving bank or UPI app before using it for collections."
        : "Enter a valid UPI ID in the format name@bankhandle, without spaces.";
    hint.style.color = valid ? "" : "#b42318";
  }
  function encodeUpiParameter(value) {
    // UPI intent parsers are not fully consistent about '+' as a space.
    // encodeURIComponent produces explicit UTF-8 percent encoding instead.
    return encodeURIComponent(String(value)).replace(/[!'()*]/g, char =>
      `%${char.charCodeAt(0).toString(16).toUpperCase()}`
    );
  }

  function buildUpiPaymentUri(student, amount) {
    if (upiSettings.payloadMode === "custom") return String(upiSettings.customContent || "").trim();
    const pa = String(upiSettings.upiId || "").trim();
    if (!upiSettings.enabled || !isValidUpiVpa(pa)) return "";
    if (upiSettings.includeAmount !== false && (!Number.isFinite(amount) || amount <= 0)) return "";

    const params = [];
    const addParam = (key, value) => {
      if (value === undefined || value === null || value === "") return;
      params.push(`${key}=${encodeUpiParameter(value)}`);
    };

    addParam("pa", pa);
    const payee = String(upiSettings.payeeName || "").trim() || schoolDetails.name || "School";
    if (upiSettings.includePayee !== false) addParam("pn", payee);
    if (upiSettings.includeAmount !== false) addParam("am", amount.toFixed(2));
    addParam("cu", String(upiSettings.currency || "INR").trim() || "INR");

    // Merchant-specific fields are optional. Keep them out of personal QR payloads
    // unless the user explicitly configures them for the receiving PSP/bank.
    addParam("mc", String(upiSettings.merchantCode || "").trim());
    addParam("mode", String(upiSettings.mode || "").trim());
    addParam("purpose", String(upiSettings.purpose || "").trim());
    const refUrl = String(upiSettings.refUrl || "").trim();
    if (refUrl) {
      try {
        const parsedRefUrl = new URL(refUrl);
        if (["http:", "https:"].includes(parsedRefUrl.protocol)) addParam("url", parsedRefUrl.href);
      } catch (_) { /* Ignore malformed optional reference URLs. */ }
    }
    addParam("x_meta", String(upiSettings.extraMeta || "").trim());
    const usedKeys = new Set(params.map(item => item.slice(0, item.indexOf("="))));
    (upiSettings.importedParams || []).forEach(([key,value]) => { if (key && !usedKeys.has(key) && value !== "") addParam(key,value); });

    const note = [];
    if (upiSettings.includeStudent !== false && student.name) note.push(student.name);
    if (upiSettings.includeRoll !== false && student.roll) note.push(`Roll ${student.roll}`);
    if (upiSettings.includeMonth !== false) {
      const month = formatBillingMonth($("billingMonth").value);
      if (month) note.push(month);
    }
    const transactionNote = (`School fee${note.length ? " - " + note.join(" - ") : ""}`)
      .replace(/\s+/g, " ").trim();
    addParam("tn", Array.from(transactionNote).slice(0, 80).join(""));

    // This is an application-generated bill reference, not a bank transaction ID.
    if (upiSettings.includeReference !== false) {
      const billingMonth = $("billingMonth").value || "";
      const identity = `${student.className || ""}|${student.roll || ""}|${student.name || ""}|${billingMonth}`;
      let hash = 2166136261;
      for (let i = 0; i < identity.length; i++) hash = Math.imul(hash ^ identity.charCodeAt(i), 16777619);
      const monthCode = billingMonth.replace(/[^0-9]/g, "").slice(0, 6);
      const rollCode = String(student.roll || "0").replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "0";
      addParam("tr", `SB${monthCode}${rollCode}${(hash >>> 0).toString(36).toUpperCase()}`.slice(0, 35));
    }

    return `upi://pay?${params.join("&")}`;
  }

  function buildUpiQrCaption(total) {
    const mode = upiSettings.labelMode || (upiSettings.showLabel ? "custom" : "none");
    if (mode === "none") return "";
    if (mode === "vpa") return escapeHtml(String(upiSettings.upiId || "").trim());
    if (mode === "amount" && upiSettings.payloadMode === "generated") return Number.isFinite(total) ? '<strong class="dynamic-value">₹' + Number(total).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + '</strong>' : "";
    return escapeHtml(String(upiSettings.labelText || "Scan to Pay").trim() || "Scan to Pay");
  }

  function renderUpiQrCodes() {
    const containers = document.querySelectorAll(".upi-payment-code[data-upi-payload]");
    if (!containers.length) return;
    if (typeof QRCode === "undefined") {
      containers.forEach(node => { node.textContent = "QR unavailable"; });
      return;
    }
    const sizeMap = { small: 18, medium: 22, large: 26, "extra-large": 32 };
    const size = sizeMap[upiSettings.qrSize] || 22;
    containers.forEach(node => {
      const payload = node.dataset.upiPayload;
      if (!payload) return;
      node.innerHTML = "";
      new QRCode(node, { text: payload, width: 256, height: 256, colorDark: "#000000", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
      node.style.setProperty("--upi-qr-size", `${size}mm`);
    });
  }

  function saveSchoolDetails() {
    schoolDetails = {
      name: $("schoolNameInput").value.trim() || DEFAULT_SCHOOL_DETAILS.name,
      address: $("schoolAddressInput").value.trim(),
      email: $("schoolEmailInput").value.trim(),
      website: $("schoolWebsiteInput").value.trim(),
      logo: schoolDetails.logo || "",
      stretchName: $("stretchSchoolName").checked,
      nameColor: /^#[0-9a-f]{6}$/i.test($("schoolNameColorInput").value) ? $("schoolNameColorInput").value : DEFAULT_SCHOOL_DETAILS.nameColor,
      nameFontFamily: ["Archivo", "DemandHeading", "DemandSans", "Georgia", "Times New Roman", "Arial", "Verdana", "Trebuchet MS"].includes($("schoolNameFontFamilyInput").value) ? $("schoolNameFontFamilyInput").value : DEFAULT_SCHOOL_DETAILS.nameFontFamily,
      nameFontWeight: ["400", "600", "700"].includes($("schoolNameWeightInput").value) ? $("schoolNameWeightInput").value : DEFAULT_SCHOOL_DETAILS.nameFontWeight
    };
    try {
      localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(schoolDetails));
    } catch (_) {
      $("status").textContent = "School details updated for this session; browser storage is unavailable.";
    }
    render();
  }
  function updateSchoolLogoPreview() {
    const preview = $("schoolLogoPreview");
    const caption = $("schoolLogoPreviewCaption");
    if (!preview) return;
    const hasCustomLogo = Boolean(schoolDetails.logo);
    preview.hidden = false;
    preview.src = schoolDetails.logo || DEFAULT_LOGO;
    preview.alt = hasCustomLogo ? "Selected school logo preview" : "Default app icon used as school logo";
    if (caption) caption.textContent = hasCustomLogo ? "Custom school logo" : "Default app icon";
  }

  function syncSchoolNameColorPresets() {
    const selectedColor = $("schoolNameColorInput").value.toLowerCase();
    document.querySelectorAll(".school-name-color-preset").forEach(button => {
      const selected = button.dataset.schoolNameColor.toLowerCase() === selectedColor;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function hydrateSchoolSettings() {
    $("schoolNameInput").value = schoolDetails.name;
    $("schoolAddressInput").value = schoolDetails.address;
    $("schoolEmailInput").value = schoolDetails.email;
    $("schoolWebsiteInput").value = schoolDetails.website;
    $("stretchSchoolName").checked = schoolDetails.stretchName !== false;
    $("schoolNameColorInput").value = /^#[0-9a-f]{6}$/i.test(schoolDetails.nameColor || "") ? schoolDetails.nameColor : DEFAULT_SCHOOL_DETAILS.nameColor;
    $("schoolNameFontFamilyInput").value = ["Archivo", "DemandHeading", "DemandSans", "Georgia", "Times New Roman", "Arial", "Verdana", "Trebuchet MS"].includes(schoolDetails.nameFontFamily) ? schoolDetails.nameFontFamily : DEFAULT_SCHOOL_DETAILS.nameFontFamily;
    syncSchoolNameColorPresets();
    $("schoolNameWeightInput").value = ["400", "600", "700"].includes(String(schoolDetails.nameFontWeight)) ? String(schoolDetails.nameFontWeight) : DEFAULT_SCHOOL_DETAILS.nameFontWeight;
    updateSchoolLogoPreview();
  }

  function saveLogoDataUrl(dataUrl) {
    const previousLogo = schoolDetails.logo || "";
    try {
      const nextDetails = { ...schoolDetails, logo: dataUrl };
      // Write first; only update the live model after storage confirms success.
      localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(nextDetails));
      schoolDetails = nextDetails;
      updateSchoolLogoPreview();
      render();
      $("status").textContent = "School logo saved. Bill preview updated.";
    } catch (error) {
      schoolDetails.logo = previousLogo;
      updateSchoolLogoPreview();
      console.error("Could not persist the selected school logo:", error);
      alert("The logo could not be saved in this browser. Choose a smaller image or clear some site storage.");
    }
  }

  function resizeLogoFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
        reject(new Error("Choose a PNG, JPG or WebP image."));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        reject(new Error("Logo file must be 5 MB or smaller."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read the selected logo."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("The selected image could not be opened."));
        image.onload = () => {
          const maxDimension = 360;
          const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("Image processing is not supported in this browser."));
            return;
          }
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const webp = canvas.toDataURL("image/webp", 0.86);
          resolve(webp.startsWith("data:image/webp,") ? webp : canvas.toDataURL("image/png"));
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  const DEFAULT_FEE_FIELDS = [
    ["Tuition fee", "tuition"],
    ["Transport Charge", "transport"],
    ["Generator charge", "generator"],
    ["Examination Fee", "examination"],
    ["Annual charge", "annual"],
    ["Previous Dues", "previousDues"]
  ];
  const FEE_LABEL_STORAGE_KEY = "nps-demand-bill-fee-labels-v1";
  let FEE_FIELDS = DEFAULT_FEE_FIELDS.map(([label, key]) => [label, key]);
  try {
    const savedFeeLabels = JSON.parse(localStorage.getItem(FEE_LABEL_STORAGE_KEY) || "{}");
    FEE_FIELDS = FEE_FIELDS.map(([label, key]) => {
      const savedLabel = typeof savedFeeLabels[key] === "string" ? savedFeeLabels[key].trim() : "";
      const isLegacyDefaultTuitionLabel = key === "tuition" && savedLabel === "Tuition fee the month of";
      return [savedLabel && !isLegacyDefaultTuitionLabel ? savedLabel.slice(0, 45) : label, key];
    });
  } catch (error) {
    console.warn("Could not load saved bill item labels:", error);
  }
  const APP_SETTINGS_KEY = "nps-demand-bill-app-settings-v1";
  let savedAppSettings = {};
  try {
    const parsedSettings = JSON.parse(localStorage.getItem(APP_SETTINGS_KEY) || "{}");
    if (parsedSettings && typeof parsedSettings === "object") savedAppSettings = parsedSettings;
  } catch (error) {
    console.warn("Could not load saved application settings:", error);
  }
  let records = [];
  let lastRequiredFieldIssues = [];
  let showSamplePreview = true;
  let extraFeeItems = Array.isArray(savedAppSettings.extraFeeItems)
    ? savedAppSettings.extraFeeItems.filter(item => item && typeof item === "object")
        .map(item => ({ label: String(item.label || "").slice(0,45), amount: String(item.amount || "") }))
    : [];
  const SAMPLE_RECORDS = [
    { name: "Aarav Kumar", fatherName: "Ramesh Kumar", section: "A", className: "5", roll: "12", month: "October", tuition: "800", transport: "300", generator: "50", examination: "100", annual: "0", previousDues: "0" },
    { name: "Ananya Singh", fatherName: "Sanjay Singh", section: "B", className: "6", roll: "8", month: "October", tuition: "900", transport: "0", generator: "50", examination: "100", annual: "500", previousDues: "200", concession: "150" },
    { name: "Rohan Kumar", fatherName: "Rajesh Kumar", section: "A", className: "7", roll: "15", month: "October", tuition: "950", transport: "250", generator: "50", examination: "100", annual: "0", previousDues: "0" },
    { name: "Priya Kumari", fatherName: "Sunil Kumar", section: "A", className: "8", roll: "21", month: "October", tuition: "1,000", transport: "300", generator: "50", examination: "100", annual: "400", previousDues: "100", concession: "200" },
    { name: "Amit Kumar", fatherName: "Manoj Kumar", section: "B", className: "3", roll: "7", month: "October", tuition: "700", transport: "0", generator: "50", examination: "100", annual: "0", previousDues: "0" },
    { name: "Neha Kumari", fatherName: "Ashok Kumar", section: "A", className: "4", roll: "18", month: "October", tuition: "750", transport: "250", generator: "50", examination: "100", annual: "200", previousDues: "0" }
  ];

  const $ = (id) => document.getElementById(id);
  const today = new Date();
  const toDateInput = (date) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };
  function suggestedBillingMonth(date = new Date()) {
    const target = new Date(date.getFullYear(), date.getMonth() + (date.getDate() > 15 ? 1 : 0), 1);
    return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}`;
  }
  function formatBillingMonth(value) {
    if (!/^\d{4}-\d{2}$/.test(value || "")) return "";
    const [year, month] = value.split("-").map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }
  function formatBillingMonthShort(value) {
    if (!/^\d{4}-\d{2}$/.test(value || "")) return "";
    const [year, month] = value.split("-").map(Number);
    const shortMonth = new Date(year, month - 1, 1)
      .toLocaleDateString("en-IN", { month: "short" })
      .replace(/\.$/, "");
    return `${shortMonth}. ${year}`;
  }
  $("billDate").value = savedAppSettings.billDate || toDateInput(today);
  $("billingMonth").value = savedAppSettings.billingMonth || suggestedBillingMonth(today);
  const defaultDeadlineMonth = $("billingMonth").value;
  const defaultPaymentDeadline = /^\d{4}-\d{2}$/.test(defaultDeadlineMonth)
    ? `${defaultDeadlineMonth}-07` : "";
  $("dueDate").value = savedAppSettings.dueDate || defaultPaymentDeadline;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }
  function money(value) {
    if (value === "" || value === null || value === undefined) return { rs: "", ps: "" };
    const amount = Number(String(value).replace(/,/g, ""));
    if (!Number.isFinite(amount)) return { rs: "", ps: "" };
    const fixed = amount.toFixed(2).split(".");
    return { rs: Number(fixed[0]).toLocaleString("en-IN"), ps: fixed[1] === "00" ? "" : fixed[1] };
  }
  function formatDate(value) {
    if (!value) return "";
    const d = new Date(value + "T00:00:00");
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).replace(/\./g, "");
  }
  function normalizeHeader(value) {
    return String(value ?? "").trim().toLowerCase().replace(/[\s_\-().\']/g, "");
  }
  const IMPORT_FIELDS = [
    ["name", "Student Name", ["name", "studentname", "studentsname", "pupilname"]],
    ["fatherName", "Father's Name", ["father", "fathername", "fathersname", "guardian", "guardianname"]],
    ["className", "Class", ["class", "classname", "standard", "grade"]],
    ["section", "Section", ["section", "sec", "classsection"]],
    ["roll", "Roll Number", ["roll", "rollno", "rollnumber", "admissionno", "admissionnumber"]],
    ["month", "Month", ["month", "tuitionmonth", "feemonth"]],
    ["tuition", "Tuition Fee", ["tuition", "tuitionfee"]],
    ["transport", "Transport Fee", ["transport", "transportcharge", "transportfee"]],
    ["generator", "Generator Fee", ["generator", "generatorcharge", "generatorfee"]],
    ["examination", "Examination Fee", ["examination", "examinationfee", "examfee"]],
    ["annual", "Annual Fee", ["annual", "annualcharge", "annualfee"]],
    ["previousDues", "Previous Dues", ["previousdues", "previousdue", "dues", "balance"]],
    ["payment", "Payment Received", ["payment", "paymentreceived", "paid", "amountpaid"]],
    ["concession", "Concession / Deduction", ["concession", "discount", "deduction", "feeconcession", "scholarship"]]
  ];

  function detectHeaderRow(rows) {
    let bestIndex = 0, bestScore = -1;
    const aliases = new Set(IMPORT_FIELDS.flatMap(([, , names]) => names));
    const limit = Math.min(rows.length, 30);
    for (let i = 0; i < limit; i++) {
      const values = (rows[i] || []).map(normalizeHeader);
      const score = values.reduce((sum, value) => sum + (aliases.has(value) ? 1 : 0), 0);
      if (score > bestScore) { bestScore = score; bestIndex = i; }
      if (score >= 2 && values.some(value => ["name", "studentname", "studentsname", "pupilname"].includes(value))) {
        return i;
      }
    }
    return bestScore > 0 ? bestIndex : 0;
  }

  function suggestFieldMapping(headers) {
    const normalized = headers.map(normalizeHeader);
    const mapping = {};
    for (const [field, , aliases] of IMPORT_FIELDS) {
      mapping[field] = normalized.findIndex(header => aliases.includes(header));
    }
    return mapping;
  }

  function mapRowsToStudents(headers, rows, mapping = suggestFieldMapping(headers), sheetLabel = "data") {
    if (mapping.name === undefined || mapping.name < 0) {
      throw new Error(`${sheetLabel}: map a column to Student Name before importing.`);
    }
    return rows
      .filter(row => row.some(value => String(value ?? "").trim() !== ""))
      .map((row, index) => {
        const get = (field) => {
          const col = Number(mapping[field]);
          const value = Number.isInteger(col) && col >= 0 ? (row[col] ?? "") : "";
          return value === null || value === undefined ? "" : String(value).trim();
        };
        const studentName = get("name");
        if (!studentName) throw new Error(`${sheetLabel}: Student Name is missing in data row ${index + 1} (worksheet row ${index + 2}).`);
        return {
          name: studentName, fatherName: get("fatherName"),
          className: get("className"), section: get("section"), roll: get("roll"),
          month: get("month"), tuition: get("tuition"), transport: get("transport"),
          generator: get("generator"), examination: get("examination"),
          annual: get("annual"), previousDues: get("previousDues"), payment: get("payment"),
          concession: get("concession")
        };
      });
  }

  function parseCsvRows(text) {
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i], next = text[i + 1];
      if (c === '"' && quoted && next === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = !quoted;
      else if (c === "," && !quoted) { row.push(cell.trim()); cell = ""; }
      else if ((c === "\n" || c === "\r") && !quoted) {
        if (c === "\r" && next === "\n") i++;
        row.push(cell.trim()); cell = "";
        if (row.some(v => v !== "")) rows.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell.trim());
    if (row.some(v => v !== "")) rows.push(row);
    if (!rows.length) throw new Error("The selected file does not contain any data.");
    rows[0][0] = String(rows[0][0] ?? "").replace(/^\uFEFF/, "");
    return rows;
  }
  function setImportProcessing(title, detail) {
    const panel = $("importProcessing");
    if (!panel) return;
    $("importProcessingTitle").textContent = title;
    $("importProcessingDetail").textContent = detail || "";
    panel.hidden = false;
    panel.dataset.state = "working";
  }
  function finishImportProcessing(message) {
    const panel = $("importProcessing");
    if (!panel) return;
    $("importProcessingTitle").textContent = "Import failed";
    $("importProcessingDetail").textContent = message || "The selected file could not be processed.";
    panel.dataset.state = "error";
  }
  function clearImportProcessing() {
    const panel = $("importProcessing");
    if (panel) {
      panel.hidden = true;
      delete panel.dataset.state;
    }
  }
  function nextPaint() {
    return new Promise(resolve => requestAnimationFrame(() => resolve()));
  }
  async function loadXlsxLibrary() {
    if (window.XLSX) return window.XLSX;
    if (window.__xlsxLoading) return window.__xlsxLoading;
    window.__xlsxLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
      // Use CORS mode so the service worker can serve the copy precached during installation.
      script.crossOrigin = "anonymous";
      script.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error("Excel reader loaded but did not initialize."));
      script.onerror = () => {
        window.__xlsxLoading = null;
        reject(new Error("Excel reader is not available offline yet. Connect to the internet, reload the app once, then try again. CSV import remains available offline."));
      };
      document.head.appendChild(script);
    });
    return window.__xlsxLoading;
  }
  async function parseExcel(file) {
    setImportProcessing("Loading Excel reader", "Checking the spreadsheet parser.");
    await nextPaint();
    const XLSX = await loadXlsxLibrary();
    setImportProcessing("Reading Excel file", "Loading workbook data into memory.");
    await nextPaint();
    const buffer = await file.arrayBuffer();
    setImportProcessing("Processing worksheets", "Reading worksheet rows and removing empty rows.");
    await nextPaint();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: false, cellStyles: true });
    if (!workbook.SheetNames?.length) throw new Error("The Excel workbook does not contain any worksheets.");
    return workbook.SheetNames.map(name => ({
      name,
      sourceWorkbook: workbook,
      rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, raw: false, defval: "" })
        .filter(row => row.some(value => String(value ?? "").trim() !== "") || true)
    })).filter(sheet => sheet.rows.length > 0);
  }
  function getStudentBillAmounts(student) {
    const rawValues = FEE_FIELDS.map(([, key]) => student[key]);
    extraFeeItems.forEach(item => { if (item.label.trim() || item.amount.trim() !== "") rawValues.push(item.amount); });
    const subtotal = rawValues.reduce((sum, raw) => {
      const text = String(raw ?? "").replace(/,/g, "").trim();
      if (!text) return sum;
      const value = Number(text);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);
    const paymentText = String(student.payment ?? "").replace(/,/g, "").trim();
    const paymentValue = paymentText === "" ? 0 : Number(paymentText);
    const concessionText = String(student.concession ?? "").replace(/,/g, "").trim();
    const concessionValue = concessionText === "" ? 0 : Number(concessionText);
    const payment = Number.isFinite(paymentValue) ? Math.max(0, paymentValue) : 0;
    const concession = Number.isFinite(concessionValue) ? Math.max(0, concessionValue) : 0;
    const amountDue = Math.max(0, subtotal - concession);
    return { subtotal, payment, concession, amountDue, balance: amountDue - payment };
  }
  function getStudentBillTotal(student) { return getStudentBillAmounts(student).balance; }
  function getPaymentPolicyIssue(student) {
    const raw = String(student.payment ?? "").replace(/,/g, "").trim();
    if (!raw) return null;
    const payment = Number(raw);
    if (!Number.isFinite(payment) || payment < 0) return { student, excess: 0, reason: "Payment Received must be a valid non-negative amount." };
    const amountDue = getStudentBillAmounts(student).amountDue;
    const allowedPayment = Math.max(0, amountDue);
    return payment > allowedPayment + 0.000001 ? { student, excess: payment - allowedPayment, isExcess: true, reason: "Payment Received exceeds the amount due." } : null;
  }

  function getConcessionPolicyIssue(student) {
    const tuitionRaw = String(student.tuition ?? "").replace(/,/g, "").trim();
    const concessionRaw = String(student.concession ?? "").replace(/,/g, "").trim();
    const tuition = tuitionRaw === "" ? 0 : Number(tuitionRaw);
    const concession = concessionRaw === "" ? 0 : Number(concessionRaw);
    if (!Number.isFinite(tuition) || !Number.isFinite(concession) || concession < 0) return null;
    return concession > tuition + 0.000001
      ? { student, excess: concession - tuition, reason: "Concession exceeds the tuition fee." }
      : null;
  }

  function amountInWordsIndian(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) return "";
    const whole = Math.floor(amount);
    const paise = Math.round((amount - whole) * 100);
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const underThousand = n => {
      let out = "";
      if (n >= 100) { out += ones[Math.floor(n / 100)] + " Hundred"; n %= 100; if (n) out += " "; }
      if (n >= 20) { out += tens[Math.floor(n / 10)]; n %= 10; if (n) out += " " + ones[n]; }
      else if (n) out += ones[n];
      return out;
    };
    const chunks = [];
    const crore = Math.floor(whole / 10000000); if (crore) chunks.push(underThousand(crore) + " Crore");
    const lakh = Math.floor((whole % 10000000) / 100000); if (lakh) chunks.push(underThousand(lakh) + " Lakh");
    const thousand = Math.floor((whole % 100000) / 1000); if (thousand) chunks.push(underThousand(thousand) + " Thousand");
    const rest = whole % 1000; if (rest) chunks.push(underThousand(rest));
    let words = chunks.join(" ") || "Zero";
    if (paise) words += " and " + underThousand(paise) + " Paise";
    return "Rupees " + words + " Only";
  }

  function billMarkup(student, isSample = false) {
    const zeroMode = $("emptyAmountMode").value === "zero";
    const hideExistingZeros = $("zeroDisplayMode").value === "blank";
    const isProvided = (key) => {
      let value;
      if (key.startsWith("__extraFee_")) value = extraFeeItems[Number(key.slice(11))]?.amount;
      else value = student[key];
      return value !== "" && value !== null && value !== undefined;
    };
    const feeItems = [...FEE_FIELDS];
    extraFeeItems.forEach((item, index) => {
      if (item.label.trim() || item.amount.trim() !== "") feeItems.push([item.label.trim() || `Additional Fee ${index + 1}`, `__extraFee_${index}`]);
    });
    const feeValue = (key) => key.startsWith("__extraFee_") ? (extraFeeItems[Number(key.slice(11))]?.amount ?? "") : student[key];
    let visibleFeeItems = feeItems;
    if ($("showOnlyAvailableFees").checked) visibleFeeItems = visibleFeeItems.filter(([, key]) => String(feeValue(key) ?? "").trim() !== "");
    if ($("hideZeroFeeItems").checked) visibleFeeItems = visibleFeeItems.filter(([, key]) => {
      const raw = String(feeValue(key) ?? "").replace(/,/g, "").trim();
      return raw === "" || !Number.isFinite(Number(raw)) || Number(raw) !== 0;
    });
    const values = feeItems.map(([, key]) => {
      const raw = String(feeValue(key) ?? "").replace(/,/g, "").trim();
      return raw === "" ? 0 : (Number(raw) || 0);
    });
    const hasAmounts = feeItems.some(([, key]) => isProvided(key));
    const subtotal = hasAmounts || zeroMode ? values.reduce((sum, n) => sum + n, 0) : null;
    const paymentRaw = String(student.payment ?? "").replace(/,/g, "").trim();
    const paymentValue = paymentRaw === "" ? 0 : Number(paymentRaw);
    const payment = Number.isFinite(paymentValue) ? Math.max(0, paymentValue) : 0;
    const deductionRaw = String(student.concession ?? "").replace(/,/g, "").trim();
    const deductionValue = deductionRaw === "" ? 0 : Number(deductionRaw);
    const deduction = Number.isFinite(deductionValue) ? Math.max(0, deductionValue) : 0;
    const balance = subtotal === null ? null : Math.max(0, subtotal - deduction) - payment;
    const total = balance === null ? null : Math.max(0, balance);
    const advanceCredit = balance !== null && balance < 0 ? Math.abs(balance) : 0;
    const totalParts = total === null ? { rs: "", ps: "" } : money(total);
    const formatAmount = value => {
      if (value === "" || value === null || value === undefined) return "";
      const n = Number(String(value).replace(/,/g, ""));
      return Number.isFinite(n) ? "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
    };
    const subtotalDisplay = subtotal === null ? "" : "₹" + subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const paymentDisplay = payment > 0 ? "₹" + payment.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
    const deductionDisplay = deduction > 0 ? "₹" + deduction.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
    const advanceCreditDisplay = advanceCredit > 0 ? "₹" + advanceCredit.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
    const feeRows = visibleFeeItems.map(([label, key], i) => {
      const rawValue = feeValue(key);
      const rawAmount = isProvided(key) ? Number(String(rawValue).replace(/,/g, "").trim()) : NaN;
      const isExistingZero = isProvided(key) && Number.isFinite(rawAmount) && rawAmount === 0;
      let displayValue = rawValue;
      if (key === "tuition" && $("concessionDisplayMode").value !== "separate") {
        const tuitionAmount = Number(String(rawValue ?? "").replace(/,/g, "").trim()) || 0;
        displayValue = Math.max(0, tuitionAmount - deduction);
      }
      const amount = isProvided(key) ? (hideExistingZeros && isExistingZero ? "" : formatAmount(displayValue)) : (zeroMode ? "₹0.00" : "");
      const selectedBillingMonth = formatBillingMonth($("billingMonth").value);
      const tuitionLabel = key === "tuition" && $("concessionDisplayMode").value !== "separate" && deduction > 0 ? "Tuition Fee (After Concession)" : label;
      const labelText = key === "tuition" && selectedBillingMonth ? `${escapeHtml(tuitionLabel)} (${escapeHtml(formatBillingMonthShort($("billingMonth").value))})` : escapeHtml(tuitionLabel);
      return `<tr class="item-row"><td class="num">${i + 1}</td><td class="particular">${labelText}</td><td class="amount">${escapeHtml(amount)}</td></tr>`;
    }).join("");
    const date = formatDate($("billDate").value);
    const billingMonth = formatBillingMonth($("billingMonth").value) || "";
    const deadline = formatDate($("dueDate").value);
    const classDisplay = [student.className, student.section]
      .map(value => String(value || "").trim())
      .filter(Boolean)
      .join("/");
    const upiUri = upiSettings.enabled && (upiSettings.payloadMode === "custom" ? Boolean(String(upiSettings.customContent || "").trim()) : total !== null && total > 0) ? buildUpiPaymentUri(student, total) : "";
    const qrSizeMap = { small: 18, medium: 22, large: 26, "extra-large": 32 };
    const qrSize = qrSizeMap[upiSettings.qrSize] || 22;
    const amountWords = total === null || total <= 0 ? "" : amountInWordsIndian(total);
    return `<article class="bill${isSample ? " sample-bill" : ""}${upiUri ? " has-upi-qr" : ""}" style="--upi-qr-size:${qrSize}mm">
      <header class="school-head redesign-school-head">
        <div class="redesign-logo-wrap">${`<img class="logo" src="${escapeHtml(schoolDetails.logo || DEFAULT_LOGO)}" alt="School logo">`}</div>
        <div class="school-identity">
          <div class="redesign-top-document-title"><strong>DEMAND BILL</strong></div>
          <div class="school-name">
            <svg class="school-name-svg" viewBox="0 0 650 68" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(schoolDetails.name)}">
              <text class="school-name-svg-text" x="325" y="37" text-anchor="middle" dominant-baseline="middle" font-family="${escapeHtml(schoolDetails.nameFontFamily || DEFAULT_SCHOOL_DETAILS.nameFontFamily)}, Arial, sans-serif" font-size="53" fill="${escapeHtml(/^#[0-9a-f]{6}$/i.test(schoolDetails.nameColor || "") ? schoolDetails.nameColor : DEFAULT_SCHOOL_DETAILS.nameColor)}" font-weight="${escapeHtml(["400", "600", "700"].includes(String(schoolDetails.nameFontWeight)) ? String(schoolDetails.nameFontWeight) : DEFAULT_SCHOOL_DETAILS.nameFontWeight)}" textLength="634" lengthAdjust="spacingAndGlyphs">${escapeHtml(String(schoolDetails.name || '').trim().toUpperCase())}</text>
            </svg>
          </div>
          <div class="school-place">${escapeHtml(schoolDetails.address)}</div>
          <div class="school-contact">
            <span class="school-contact-item"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span>${escapeHtml(schoolDetails.email)}</span></span>
            <span class="school-contact-item"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg><span>${escapeHtml(schoolDetails.website)}</span></span>
          </div>
        </div>
      </header>
      <section class="redesign-document-heading">
        ${savedAppSettings.showCopyDesignation ? `<span class="redesign-copy-designation">${escapeHtml((savedAppSettings.copyDesignationText || "Parent's Copy").trim() || "Parent's Copy")}</span>` : ""}
      </section>
      <div class="redesign-period-row">
        <span><b class="static-label bill-date-label">Date:</b> <strong class="dynamic-value">${escapeHtml(date)}</strong></span>
        <span><b class="static-label bill-month-label">Month:</b> <strong class="dynamic-value">${escapeHtml(billingMonth)}</strong></span>
      </div>
      <section class="student-info redesign-student-info${savedAppSettings.studentDetailsLayout === "compact" ? " student-info-compact" : ""}">
        ${String(student.name || "").trim() || String(student.fatherName || "").trim() ? `<div class="student-info-column student-info-primary">
          ${String(student.name || "").trim() ? `<div class="student-info-field"><span class="info-label">Student Name</span><strong class="student-info-value">${escapeHtml(student.name || "")}</strong></div>` : ""}
          ${String(student.fatherName || "").trim() ? `<div class="student-info-field"><span class="info-label">Father's Name</span><strong class="student-info-value">${escapeHtml(student.fatherName || "")}</strong></div>` : ""}
        </div>` : ""}
        ${String(classDisplay || "").trim() || String(student.roll || "").trim() ? `<div class="student-info-column student-info-secondary">
          ${String(classDisplay || "").trim() ? `<div class="student-info-field"><span class="info-label">Class</span><strong class="student-info-value">${escapeHtml(classDisplay)}</strong></div>` : ""}
          ${String(student.roll || "").trim() ? `<div class="student-info-field"><span class="info-label">Roll No.</span><strong class="student-info-value">${escapeHtml(student.roll || "")}</strong></div>` : ""}
        </div>` : ""}
      </section>
      <table class="fee-table redesign-fee-table">
        <colgroup><col class="num"><col class="particular"><col class="amount"></colgroup>
        <thead><tr><th class="num">S.N</th><th class="particular">Particulars</th><th class="amount">Amount (₹)</th></tr></thead>
        <tbody>${feeRows}<tr class="flex-space"><td></td><td></td><td></td></tr></tbody>
        <tfoot>
           ${$("concessionDisplayMode").value === "separate" && deduction > 0 ? `
             <tr class="summary-row subtotal-row"><td colspan="2">TOTAL BILL</td><td class="amount">${$("showTotalValue").checked ? escapeHtml(subtotalDisplay) : ""}</td></tr>
             <tr class="summary-row deduction-row"><td colspan="2">CONCESSION</td><td class="amount">${$("showTotalValue").checked ? "−" + escapeHtml(deductionDisplay) : ""}</td></tr>
           ` : ""}
           <tr class="net-payable-row"><td colspan="2">AMOUNT PAYABLE</td><td class="amount">${$("showTotalValue").checked && total !== null ? "₹" + Number(total).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}</td></tr>
         </tfoot>
      </table>
      ${amountWords ? `<div class="redesign-amount-words"><b class="static-label">In Words:</b> <strong class="dynamic-value">${escapeHtml(amountWords)}.</strong></div>` : ""}
      <div class="bill-bottom-area${upiUri ? " has-upi-qr" : ""}">
        <div class="bill-bottom-left">
          <div class="bill-payment-details">
            <div class="payment-deadline"><span>Please pay before </span><strong class="dynamic-value">${escapeHtml(deadline)}</strong><span>.</span></div>
          </div>
          <footer class="bill-footer"><div class="bill-footer-main"><span>THANKS</span><span class="signature"><span class="signature-line"></span>Issuing Officer</span></div></footer>
        </div>
        ${upiUri ? `<div class="upi-payment is-visible"><div class="upi-payment-code" data-upi-payload="${escapeHtml(upiUri)}" aria-label="UPI payment QR code"></div>${upiSettings.showLabel !== false ? `<span class="upi-payment-label"><span class="static-label">${buildUpiQrCaption(total)}</span></span>` : ""}</div>` : ""}
      </div>
    </article>`;
  }

  let extraFeeUpdateTimer = 0;

  function scheduleExtraFeeUpdate() {
    if (extraFeeUpdateTimer) clearTimeout(extraFeeUpdateTimer);
    extraFeeUpdateTimer = setTimeout(() => {
      extraFeeUpdateTimer = 0;
      saveAppSettings();
      render();
    }, 300);
  }

  function flushExtraFeeUpdate() {
    if (extraFeeUpdateTimer) clearTimeout(extraFeeUpdateTimer);
    extraFeeUpdateTimer = 0;
    saveAppSettings();
    render();
  }

  function renderExtraFeeRows() {
    const container = $("extraFeeRows");
    container.innerHTML = extraFeeItems.map((item, index) => `
      <div class="extra-fee-row" data-extra-fee-row="${index}">
        <input type="text" maxlength="45" placeholder="Fee item name" aria-label="Additional fee item name" data-extra-fee-label="${index}" value="${escapeHtml(item.label)}">
        <input type="number" min="0" step="0.01" inputmode="decimal" placeholder="Amount (₹)" aria-label="Additional fee amount" data-extra-fee-amount="${index}" value="${escapeHtml(item.amount)}">
        <button type="button" class="secondary" data-remove-extra-fee="${index}" aria-label="Remove fee item">Remove</button>
      </div>`).join("");
  }

  function applyStaticTextColor(value) {
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(String(value || "")) ? String(value) : "#526174";
    document.documentElement.style.setProperty("--bill-static-text-setting", safeColor);
    const picker = $("staticTextColor");
    const output = $("staticTextColorValue");
    if (picker && picker.value.toLowerCase() !== safeColor.toLowerCase()) picker.value = safeColor;
    if (output) output.value = safeColor.toUpperCase();
    return safeColor;
  }

  const BILL_FONT_DB_NAME = "nps-demand-bill-fonts-v1";
  const BILL_FONT_STORE = "uploadedFonts";
  let uploadedBillFonts = [];
  let uploadedBillFontUrls = new Map();
  let googleFontStylesheet = null;

  function openBillFontDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB is not available in this browser."));
      const request = indexedDB.open(BILL_FONT_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BILL_FONT_STORE)) db.createObjectStore(BILL_FONT_STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open font storage."));
    });
  }

  async function readUploadedBillFonts() {
    const db = await openBillFontDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BILL_FONT_STORE, "readonly");
      const request = tx.objectStore(BILL_FONT_STORE).getAll();
      request.onsuccess = () => { db.close(); resolve(request.result || []); };
      request.onerror = () => { db.close(); reject(request.error || new Error("Could not read uploaded fonts.")); };
    });
  }

  async function writeUploadedBillFont(font) {
    const db = await openBillFontDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BILL_FONT_STORE, "readwrite");
      tx.objectStore(BILL_FONT_STORE).put(font);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error("Could not save uploaded font.")); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error("Font storage was interrupted.")); };
    });
  }

  async function deleteUploadedBillFont(id) {
    const db = await openBillFontDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BILL_FONT_STORE, "readwrite");
      tx.objectStore(BILL_FONT_STORE).delete(id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error("Could not remove uploaded font.")); };
    });
  }

  function safeFontFamilyName(value) {
    return String(value || "").replace(/[\r\n"'\\;]/g, "").trim().slice(0, 80);
  }

  function applyBillFontFamily(family) {
    const safeFamily = safeFontFamilyName(family) || "DemandSans";
    document.documentElement.style.setProperty("--bill-text-font-family", JSON.stringify(safeFamily));
    return safeFamily;
  }

  function applyBillFontWeight(weight) {
    const safeWeight = ["400", "500", "600", "700"].includes(String(weight)) ? String(weight) : "600";
    document.documentElement.style.setProperty("--bill-text-font-weight", safeWeight);
    const control = $("billFontWeight");
    if (control) control.value = safeWeight;
    return safeWeight;
  }

  function renderUploadedBillFontOptions(selectedId = "") {
    const field = $("uploadedFontField");
    const select = $("uploadedBillFont");
    if (!field || !select) return;
    select.replaceChildren();
    uploadedBillFonts.forEach(font => {
      const option = document.createElement("option");
      option.value = font.id;
      option.textContent = font.name;
      select.appendChild(option);
    });
    field.hidden = uploadedBillFonts.length === 0;
    if (selectedId && uploadedBillFonts.some(font => font.id === selectedId)) select.value = selectedId;
  }

  function getUploadedBillFontWeight(font) {
    const savedWeight = String(font?.weight || "");
    if (["400", "500", "600", "700"].includes(savedWeight)) return savedWeight;

    const fileName = String(font?.name || font?.family || "").toLowerCase();
    if (/(^|[\s_-])(semi[- ]?bold|demi[- ]?bold)([\s_.-]|$)/.test(fileName)) return "600";
    if (/(^|[\s_-])(medium)([\s_.-]|$)/.test(fileName)) return "500";
    if (/(^|[\s_-])(bold)([\s_.-]|$)/.test(fileName)) return "700";
    return "400";
  }

  function activateUploadedBillFont(font) {
    if (!font?.id || !font.blob) return false;
    let url = uploadedBillFontUrls.get(font.id);
    if (!url) {
      url = URL.createObjectURL(font.blob);
      uploadedBillFontUrls.set(font.id, url);
    }
    const family = safeFontFamilyName(font.family || font.name);
    let style = document.getElementById("uploadedBillFontFaces");
    if (!style) {
      style = document.createElement("style");
      style.id = "uploadedBillFontFaces";
      document.head.appendChild(style);
    }
    const escapedUrl = url.replace(/["\\\n\r]/g, "");
    style.textContent = (style.textContent || "") +
      `\n@font-face{font-family:${JSON.stringify(family)};src:url("${escapedUrl}");font-style:normal;font-weight:${getUploadedBillFontWeight(font)};font-display:swap;}\n`;
    applyBillFontFamily(family);
    return true;
  }

  function parseGoogleFontFamilies(url) {
    const parsed = new URL(url);
    return [...new Set(parsed.searchParams.getAll("family").map(value => {
      const family = value.split(":")[0].replace(/\+/g, " ").trim();
      return safeFontFamilyName(family);
    }).filter(Boolean))];
  }

  function parseGoogleFontFamily(url) {
    return parseGoogleFontFamilies(url)[0] || "";
  }

  async function loadGoogleFontCss(rawUrl, persist = true) {
    let parsed;
    try { parsed = new URL(String(rawUrl || "").trim()); }
    catch (_) { throw new Error("Enter a valid Google Fonts CSS URL."); }
    if (parsed.protocol !== "https:" || parsed.hostname !== "fonts.googleapis.com" ||
        !["/css", "/css2"].includes(parsed.pathname) || !parsed.searchParams.has("family")) {
      throw new Error("Use a Google Fonts CSS URL from https://fonts.googleapis.com/css or /css2.");
    }
    const families = parseGoogleFontFamilies(parsed.href);
    if (!families.length) throw new Error("The Google Fonts URL does not contain a valid family name.");
    const family = families[0];
    const existing = document.getElementById("googleBillFontStylesheet");
    if (existing) existing.remove();
    const link = document.createElement("link");
    link.id = "googleBillFontStylesheet";
    link.rel = "stylesheet";
    link.href = parsed.href;
    const loaded = new Promise((resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => reject(new Error("Google Fonts could not be loaded. Check the URL and internet connection."));
    });
    document.head.appendChild(link);
    await loaded;
    googleFontStylesheet = parsed.href;
    const selector = $("billFontFamily");
    selector.querySelectorAll('option[data-google-font="true"]').forEach(option => option.remove());
    families.forEach((fontFamily, index) => {
      const option = document.createElement("option");
      option.value = "google:" + fontFamily;
      option.textContent = fontFamily + " (Google Fonts)";
      option.dataset.googleFont = "true";
      selector.appendChild(option);
      try { document.fonts.load(`600 12px ${JSON.stringify(fontFamily)}`); } catch (_) {}
      if (index === 0) applyBillFontFamily(fontFamily);
    });
    selector.value = "google:" + family;
    $("googleFontCssUrl").value = parsed.href;
    $("googleFontStatus").textContent = "Loaded " + family + ".";
    if (persist) {
      savedAppSettings.googleFontCssUrl = parsed.href;
      savedAppSettings.billFontFamily = family;
      saveAppSettings();
    }
    return families;
  }

  async function initializeBillFonts() {
    try {
      uploadedBillFonts = await readUploadedBillFonts();
      uploadedBillFonts.forEach(font => {
        if (!font?.id || !font.blob) return;
        const url = URL.createObjectURL(font.blob);
        uploadedBillFontUrls.set(font.id, url);
        const style = document.createElement("style");
        style.textContent = `@font-face{font-family:${JSON.stringify(safeFontFamilyName(font.family || font.name))};src:url("${url}");font-style:normal;font-weight:${getUploadedBillFontWeight(font)};font-display:swap;}`;
        document.head.appendChild(style);
      });
      renderUploadedBillFontOptions(savedAppSettings.uploadedBillFontId || "");
      const selectedUpload = uploadedBillFonts.find(font => font.id === savedAppSettings.uploadedBillFontId);
      if (selectedUpload) activateUploadedBillFont(selectedUpload);
      else if (savedAppSettings.googleFontCssUrl) {
        const families = await loadGoogleFontCss(savedAppSettings.googleFontCssUrl, false);
        const selected = families.find(family => family === savedAppSettings.billFontFamily) || families[0];
        applyBillFontFamily(selected);
        $("billFontFamily").value = "google:" + selected;
      } else {
        const family = savedAppSettings.billFontFamily || "DemandSans";
        applyBillFontFamily(family);
        const familyControl = $("billFontFamily");
        if (familyControl && Array.from(familyControl.options).some(option => option.value === family)) {
          familyControl.value = family;
        }
      }
    } catch (error) {
      console.warn("Could not initialize custom bill fonts:", error);
      const status = $("googleFontStatus");
      if (status) status.textContent = "Custom font storage is unavailable; built-in fonts remain available.";
      applyBillFontFamily(savedAppSettings.billFontFamily || "DemandSans");
    }
    applyBillFontWeight(savedAppSettings.billFontWeight || "600");
  }

  async function handleUploadedBillFonts(files) {
    const selectedFiles = Array.from(files || []);
    if (!selectedFiles.length) return;
    try {
      for (const file of selectedFiles) {
        const extension = file.name.split(".").pop().toLowerCase();
        if (!["ttf", "otf", "woff", "woff2"].includes(extension)) throw new Error(file.name + ": unsupported font format.");
        if (file.size > 10 * 1024 * 1024) throw new Error(file.name + ": font files must be 10 MB or smaller.");
        const name = safeFontFamilyName(file.name.replace(/\.[^.]+$/, "")) || "Uploaded Font";
        const id = "font-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
        const blob = file.slice(0, file.size, file.type || "font/" + extension);
        const font = { id, name, family: name, weight: getUploadedBillFontWeight({ name }), format: extension, blob, addedAt: Date.now() };
        await writeUploadedBillFont(font);
        uploadedBillFonts.push(font);
      }
      renderUploadedBillFontOptions(uploadedBillFonts[uploadedBillFonts.length - 1]?.id || "");
      const selected = uploadedBillFonts[uploadedBillFonts.length - 1];
      if (selected) {
        activateUploadedBillFont(selected);
        savedAppSettings.uploadedBillFontId = selected.id;
        savedAppSettings.billFontFamily = selected.family;
        saveAppSettings();
      }
      $("googleFontStatus").textContent = selectedFiles.length + " font file(s) saved in this browser.";
    } catch (error) {
      $("googleFontStatus").textContent = error.message || "Could not save the selected font.";
    } finally {
      $("billCustomFontFiles").value = "";
    }
  }

  function hydrateAppSettings() {
    const controls = {
      emptyAmountMode: savedAppSettings.emptyAmountMode,
      zeroDisplayMode: savedAppSettings.zeroDisplayMode,
      showTotalValue: savedAppSettings.showTotalValue,
      showOnlyAvailableFees: savedAppSettings.showOnlyAvailableFees,
      demandBillGenerationMode: savedAppSettings.demandBillGenerationMode || (savedAppSettings.skipZeroBills === false ? "all" : "dues"),
      hideZeroFeeItems: savedAppSettings.hideZeroFeeItems,
      sampleCount: savedAppSettings.sampleCount,
      staticTextColor: savedAppSettings.staticTextColor,
      billFontWeight: savedAppSettings.billFontWeight || "600",
      studentDetailsLayout: savedAppSettings.studentDetailsLayout === "compact" ? "compact" : "separate",
      paymentExcessPolicy: savedAppSettings.paymentExcessPolicy === "credit" ? "credit" : "reject",
      concessionDisplayMode: savedAppSettings.concessionDisplayMode === "separate" ? "separate" : "tuition",
      showCopyDesignation: savedAppSettings.showCopyDesignation ?? false,
      copyDesignationText: savedAppSettings.copyDesignationText || "Parent's Copy",
      requireStudentName: true,
      requireFatherName: savedAppSettings.requiredStudentFields?.fatherName ?? false,
      requireClassName: savedAppSettings.requiredStudentFields?.className ?? false,
      requireSection: savedAppSettings.requiredStudentFields?.section ?? false,
      requireRoll: savedAppSettings.requiredStudentFields?.roll ?? false
    };
    Object.entries(controls).forEach(([id, value]) => {
      const element = $(id);
      if (!element || value === undefined) return;
      if (element.type === "checkbox") element.checked = Boolean(value);
      else element.value = String(value);
    });
    applyStaticTextColor(savedAppSettings.staticTextColor || "#526174");
    applyBillFontWeight(savedAppSettings.billFontWeight || "600");
    if ($("googleFontCssUrl")) $("googleFontCssUrl").value = savedAppSettings.googleFontCssUrl || "";
    const copyTextField = $("copyDesignationTextField");
    if (copyTextField) copyTextField.hidden = !Boolean(savedAppSettings.showCopyDesignation);
  }

  function saveAppSettings() {
    const settings = {
      billDate: $("billDate").value,
      billingMonth: $("billingMonth").value,
      dueDate: $("dueDate").value,
      emptyAmountMode: $("emptyAmountMode").value,
      zeroDisplayMode: $("zeroDisplayMode").value,
      showTotalValue: $("showTotalValue").checked,
      showOnlyAvailableFees: $("showOnlyAvailableFees").checked,
      demandBillGenerationMode: $("demandBillGenerationMode").value,
      hideZeroFeeItems: $("hideZeroFeeItems").checked,
      sampleCount: $("sampleCount").value,
      staticTextColor: $("staticTextColor")?.value || "#526174",
      billFontFamily: savedAppSettings.billFontFamily || "DemandSans",
      billFontWeight: $("billFontWeight")?.value || "600",
      googleFontCssUrl: savedAppSettings.googleFontCssUrl || "",
      uploadedBillFontId: savedAppSettings.uploadedBillFontId || "",
      studentDetailsLayout: $("studentDetailsLayout")?.value === "compact" ? "compact" : "separate",
      paymentExcessPolicy: $("paymentExcessPolicy")?.value === "credit" ? "credit" : "reject",
      concessionDisplayMode: $("concessionDisplayMode")?.value === "separate" ? "separate" : "tuition",
      showCopyDesignation: $("showCopyDesignation")?.checked || false,
      copyDesignationText: $("copyDesignationText")?.value.trim() || "Parent's Copy",
      requiredStudentFields: {
        fatherName: $("requireFatherName")?.checked || false,
        className: $("requireClassName")?.checked || false,
        section: $("requireSection")?.checked || false,
        roll: $("requireRoll")?.checked || false
      },
      extraFeeItems
    };
    try {
      localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(settings));
      savedAppSettings = settings;
    } catch (error) {
      console.warn("Could not save application settings:", error);
      const status = $("status");
      if (status) status.textContent = "Some settings could not be saved. Check available browser storage.";
    }
  }

  function fitSchoolNames() {
    document.querySelectorAll("#pages .school-name").forEach(container => {
      const svg = container.querySelector(".school-name-svg");
      const text = container.querySelector(".school-name-svg-text");
      if (!svg || !text) return;

      const name = String(svg.getAttribute("aria-label") || "").trim().toUpperCase();
      text.textContent = name || " ";
      svg.setAttribute("aria-label", name || "School Name");
      text.setAttribute("fill", /^#[0-9a-f]{6}$/i.test(schoolDetails.nameColor || "") ? schoolDetails.nameColor : DEFAULT_SCHOOL_DETAILS.nameColor);
      text.setAttribute("font-weight", ["400", "600", "700"].includes(String(schoolDetails.nameFontWeight)) ? String(schoolDetails.nameFontWeight) : DEFAULT_SCHOOL_DETAILS.nameFontWeight);

      // Preserve the existing Stretch school name setting.
      if ($("stretchSchoolName")?.checked !== false) {
        text.setAttribute("textLength", "634");
        text.setAttribute("lengthAdjust", "spacingAndGlyphs");
      } else {
        text.removeAttribute("textLength");
        text.removeAttribute("lengthAdjust");
      }
    });
  }

  function observeSchoolNameWidths() {
    // SVG scales naturally with its parent; no canvas measurement is required.
    fitSchoolNames();
  }

  window.addEventListener("beforeprint", fitSchoolNames);
  window.addEventListener("afterprint", fitSchoolNames);

  function getRequiredFieldIssues(studentList) {
    const requiredFields = [
      ["name", "Student Name", true],
      ["fatherName", "Father's Name", $("requireFatherName")?.checked || false],
      ["className", "Class", $("requireClassName")?.checked || false],
      ["section", "Section", $("requireSection")?.checked || false],
      ["roll", "Roll Number", $("requireRoll")?.checked || false]
    ].filter(([, , required]) => required);
    return studentList.map((student, index) => ({
      student,
      index,
      missing: requiredFields.filter(([key]) => !String(student?.[key] ?? "").trim()).map(([, label]) => label)
    })).filter(item => item.missing.length);
  }

  let selectedClassFilter = "all";

  function updateClassFilterOptions() {
    const field = $("classFilterField");
    const select = $("classFilter");
    if (!field || !select) return;
    const classValues = [...new Set(records
      .map(student => String(student.className ?? "").trim())
      .filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
    if (selectedClassFilter !== "all" && !classValues.includes(selectedClassFilter)) {
      selectedClassFilter = "all";
    }
    select.innerHTML = [
      '<option value="all">All Classes</option>',
      ...classValues.map(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        return option.outerHTML;
      })
    ].join("");
    select.value = selectedClassFilter;
    field.hidden = showSamplePreview || classValues.length < 2;
    select.disabled = showSamplePreview || classValues.length < 2;
  }

  function render() {
    updateBillsActionVisibility();
    updateClassFilterOptions();
    const sampleCount = Math.min(6, Math.max(1, Number($("sampleCount").value) || 2));
    const sourceRecords = showSamplePreview
      ? SAMPLE_RECORDS.slice(0, sampleCount)
      : (selectedClassFilter === "all"
        ? records
        : records.filter(student => String(student.className ?? "").trim() === selectedClassFilter));
    lastRequiredFieldIssues = getRequiredFieldIssues(sourceRecords);
    const allPaymentIssues = !showSamplePreview ? sourceRecords.map(getPaymentPolicyIssue).filter(Boolean) : [];
    const paymentPolicyIssues = allPaymentIssues.filter(item => !item.isExcess || $("paymentExcessPolicy").value === "reject");
    const concessionPolicyIssues = !showSamplePreview ? sourceRecords.map(getConcessionPolicyIssue).filter(Boolean) : [];
    const invalidStudents = new Set([...lastRequiredFieldIssues.map(item => item.student), ...paymentPolicyIssues.map(item => item.student), ...concessionPolicyIssues.map(item => item.student)]);
    const validRecords = sourceRecords.filter(student => !invalidStudents.has(student));
    const skippedRequiredCount = lastRequiredFieldIssues.length;
    const skippedPaymentCount = paymentPolicyIssues.length;
    const demandBillGenerationMode = $("demandBillGenerationMode").value || "dues";
    const shouldGenerateDemandBill = student => {
      const balance = getStudentBillTotal(student);
      if (demandBillGenerationMode === "dues-paid") return balance >= 0;
      if (demandBillGenerationMode === "all") return true;
      return balance > 0;
    };
    const skippedByGenerationCount = validRecords.filter(student => !shouldGenerateDemandBill(student)).length;
    const displayRecords = validRecords.filter(shouldGenerateDemandBill);
    if (!displayRecords.length) {
      const paymentMessage = paymentPolicyIssues.length
        ? paymentPolicyIssues.slice(0, 5).map(item => `${item.student.name || "Unnamed student"}: ${item.reason}${item.excess > 0 ? " Excess ₹" + item.excess.toFixed(2) : ""}`).join(" ")
        : "";
      const concessionMessage = concessionPolicyIssues.slice(0, 5).map(item => item.student.name + ": " + item.reason + " Tuition ₹" + Number(item.student.tuition || 0).toFixed(2) + ", concession ₹" + Number(item.student.concession || 0).toFixed(2) + ".").join(" ");
      const emptyMessage = paymentMessage || concessionMessage || (skippedRequiredCount
        ? `${skippedRequiredCount} student record(s) skipped because required details are missing.`
        : sourceRecords.length && skippedByGenerationCount
          ? `${skippedByGenerationCount} student bill(s) were excluded by the Demand Bill Generation setting.`
          : "Import an Excel (.xlsx / .xls) or CSV file, or select Preview sample bill to inspect the layout.");
      $("upiGeneratedPayloadText").value = "No QR payload is currently generated.";
      $("upiGeneratedPayloadStudent").textContent = "No visible student bill is available for payload preview.";
      $("pages").innerHTML = `<div class="empty-state"><strong>${sourceRecords.length ? "No printable bills remain" : "No demand bills generated yet"}</strong>${emptyMessage}</div>`;
      $("status").textContent = `${skippedRequiredCount ? `${skippedRequiredCount} record(s) skipped: required details missing. ` : ""}${skippedByGenerationCount ? `${skippedByGenerationCount} student(s) excluded by Demand Bill Generation setting · ` : ""}No printable bills remain.`;
      $("printBtn").disabled = true;
      $("clearBtn").disabled = records.length === 0;
      return;
    }
    const pages = [];
    for (let i = 0; i < displayRecords.length; i += 4) {
      const group = displayRecords.slice(i, i + 4);
      while (group.length < 4) group.push(null);
      pages.push(`<section class="page">${group.map(student => student ? billMarkup(student, showSamplePreview) : '<article class="bill empty-slot" aria-hidden="true"></article>').join("")}</section>`);
    }
    $("pages").innerHTML = pages.join("");
    observeSchoolNameWidths();
    renderUpiQrCodes();
    fitSchoolNames();
    const requiredSkipNote = skippedRequiredCount ? ` · ${skippedRequiredCount} record(s) skipped: required details missing` : "";
    const paymentSkipNote = skippedPaymentCount ? ` · ${skippedPaymentCount} record(s) rejected: payment exceeds bill amount` : "";
    const creditWarningNote = !showSamplePreview && $("paymentExcessPolicy").value === "credit" && displayRecords.some(student => getStudentBillTotal(student) < 0) ? " · Advance credit shown and carried forward" : "";
    const generationSkipNote = skippedByGenerationCount ? ` · ${skippedByGenerationCount} student(s) excluded by Demand Bill Generation setting` : "";
    $("status").textContent = showSamplePreview
      ? `Sample preview · ${displayRecords.length} bill(s) shown${requiredSkipNote}${generationSkipNote} · Illustrative data only; imported data is unchanged.`
      : `${displayRecords.length} bill(s) ready${requiredSkipNote}${paymentSkipNote}${generationSkipNote}${creditWarningNote} · ${Math.ceil(displayRecords.length / 4)} A4 page(s).`;
    $("printBtn").disabled = false;
    $("clearBtn").disabled = records.length === 0;
    const payloadStudent = displayRecords[0];
    const payload = buildUpiPaymentUri(payloadStudent, getStudentBillTotal(payloadStudent));
    $("upiGeneratedPayloadText").value = payload || "No QR payload is currently generated.";
    $("upiGeneratedPayloadStudent").textContent = payload ? "Payload preview for " + (payloadStudent.name || "Student") + " · Class " + (payloadStudent.className || "-") + " · Roll " + (payloadStudent.roll || "-") : "Enable UPI QR and configure a valid payload to preview it.";
    const previewViewport = $("billPreviewViewport");
    if (previewViewport) {
      previewViewport.scrollLeft = 0;
      requestAnimationFrame(() => { previewViewport.scrollLeft = 0; });
    }
  }

  hydrateSchoolSettings();
  document.querySelectorAll(".school-name-color-preset").forEach(button => {
    button.addEventListener("click", () => {
      $("schoolNameColorInput").value = button.dataset.schoolNameColor;
      syncSchoolNameColorPresets();
      saveSchoolDetails();
    });
  });
  $("schoolNameColorInput").addEventListener("input", syncSchoolNameColorPresets);
  let schoolDetailsInputTimer = 0;
  ["schoolNameInput", "schoolNameColorInput", "schoolNameFontFamilyInput", "schoolNameWeightInput", "schoolAddressInput", "schoolEmailInput", "schoolWebsiteInput", "stretchSchoolName"].forEach(id => {
    const field = $(id);
    field.addEventListener("change", () => {
      if (schoolDetailsInputTimer) clearTimeout(schoolDetailsInputTimer);
      saveSchoolDetails();
    });
    if (id !== "stretchSchoolName") {
      field.addEventListener("input", () => {
        if (schoolDetailsInputTimer) clearTimeout(schoolDetailsInputTimer);
        schoolDetailsInputTimer = setTimeout(() => {
          schoolDetailsInputTimer = 0;
          saveSchoolDetails();
        }, 180);
      });
    }
    field.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        if (schoolDetailsInputTimer) clearTimeout(schoolDetailsInputTimer);
        schoolDetailsInputTimer = 0;
        saveSchoolDetails();
      }
    });
  });

  $("schoolLogoInput").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const logoDataUrl = await resizeLogoFile(file);
      saveLogoDataUrl(logoDataUrl);
    } catch (error) {
      alert(error.message || "Could not update the school logo.");
    } finally {
      event.target.value = "";
    }
  });

  $("resetLogoBtn").addEventListener("click", () => {
    schoolDetails.logo = "";
    try {
      localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(schoolDetails));
      updateSchoolLogoPreview();
      $("status").textContent = "Default school logo restored.";
      render();
    } catch (_) {
      alert("Could not update browser storage.");
    }
  });

  let pendingImportSheets = [];
  let pendingImportReview = null;
  let importWizardStep = "configure";
  let importedSourceSheets = [];
  let importedSourceWorkbook = null;
  let importedSourceFileName = "";
  let activeImportFileName = "";
  let isRemappingImportedSource = false;

  function cloneImportSheets(sheets) {
    return sheets.map(sheet => ({
      ...sheet,
      rows: sheet.rows.map(row => [...row]),
      mapping: { ...sheet.mapping }
    }));
  }

  function updateRemapImportedButton() {
    const button = $("remapImportedFileBtn");
    if (!button) return;
    const canRemap = importedSourceSheets.length > 0 && !showSamplePreview;
    // Show Remap only when a real imported source workbook is available.
    button.hidden = !canRemap;
    button.disabled = !canRemap;
    button.setAttribute("aria-disabled", String(!canRemap));
    button.title = canRemap
      ? "Remap the previously imported Excel or CSV file"
      : (showSamplePreview ? "Hide sample preview to access remapping" : "Import an Excel or CSV file before remapping");
  }

  function updateBillsActionVisibility() {
    const sampleCount = $("sampleCount");
    const demoButton = $("previewDemoBtn");
    const realButton = $("previewRealBtn");
    if (sampleCount) sampleCount.disabled = !showSamplePreview;
    if (demoButton) {
      demoButton.classList.toggle("is-active", showSamplePreview);
      demoButton.setAttribute("aria-pressed", String(showSamplePreview));
    }
    if (realButton) {
      realButton.classList.toggle("is-active", !showSamplePreview);
      realButton.setAttribute("aria-pressed", String(!showSamplePreview));
      realButton.disabled = records.length === 0;
      realButton.title = records.length === 0 ? "Import student data to preview real bills" : "Preview imported student bills";
    }
    updateRemapImportedButton();
    const nextMonthButton = $("downloadNextMonthXlsxBtn");
    if (nextMonthButton) nextMonthButton.hidden = showSamplePreview || records.length === 0;
  }

  function openImportWizard(sheets, fileName, options = {}) {
    activeImportFileName = fileName;
    pendingImportSheets = sheets.map((sheet, index) => {
      const hasSavedMapping = options.remap === true && sheet.mapping && typeof sheet.mapping === "object";
      const headerIndex = hasSavedMapping && Number.isInteger(sheet.headerIndex)
        ? sheet.headerIndex : detectHeaderRow(sheet.rows);
      return {
        ...sheet,
        id: `import-sheet-${index}`,
        selected: options.remap === true ? sheet.selected !== false : true,
        headerIndex,
        mapping: hasSavedMapping ? { ...sheet.mapping } : suggestFieldMapping(sheet.rows[headerIndex] || [])
      };
    });
    pendingImportReview = null;
    importWizardStep = "configure";
    isRemappingImportedSource = options.remap === true;
    $("importWizardTitle").textContent = isRemappingImportedSource ? "Remap imported file" : "Review import data";
    $("importContinue").textContent = isRemappingImportedSource ? "Review remapped data" : "Review mapped data";
    $("importFileSummary").textContent = `${fileName} · ${pendingImportSheets.length} worksheet(s) found${isRemappingImportedSource ? " · Existing imported records will be updated after confirmation" : ""}`;
    $("importWizardError").textContent = "";
    renderImportWizard();
    $("importWizard").classList.add("open");
    document.body.classList.add("import-dialog-open");
  }

  let activeMappingSheetIndex = null;
  let activeMappingDraft = null;

  function renderImportWizard() {
    const selectedSheets = pendingImportSheets.filter(sheet => sheet.selected);
    const selectionList = $("sheetSelectionList");
    selectionList.innerHTML = pendingImportSheets.map((sheet, index) => {
      const rowCount = Math.max(0, sheet.rows.length - sheet.headerIndex - 1);
      const mappedCount = IMPORT_FIELDS.filter(([field]) => Number(sheet.mapping[field]) >= 0).length;
      const hasStudentName = Number.isInteger(Number(sheet.mapping.name)) && Number(sheet.mapping.name) >= 0;
      return `
        <article class="sheet-selection-card${sheet.selected ? " is-selected" : ""}${hasStudentName ? "" : " needs-mapping"}">
          <label class="sheet-selection-main" for="sheet-choice-${index}">
            <input id="sheet-choice-${index}" type="checkbox" data-sheet-picker="${index}" ${sheet.selected ? "checked" : ""}>
            <span class="sheet-selection-copy">
              <strong>${escapeHtml(sheet.name)}</strong>
              <small>${rowCount} data row(s) · ${mappedCount}/${IMPORT_FIELDS.length} fields mapped</small>
            </span>
            <span class="sheet-selection-status ${hasStudentName ? "is-ready" : "needs-attention"}">
              ${hasStudentName ? "Ready" : "Check mapping"}
            </span>
          </label>
          <button type="button" class="map-fields-button" data-open-mapping="${index}" aria-label="${mappedCount > 0 ? "Remap" : "Map"} columns for ${escapeHtml(sheet.name)}">
            <span aria-hidden="true">⇄</span> ${mappedCount > 0 ? "Remap fields" : "Map fields"}
          </button>
        </article>`;
    }).join("");

    $("sheetSelectionSummary").textContent =
      `${selectedSheets.length} of ${pendingImportSheets.length} worksheet(s) selected`;
    $("selectAllSheets").disabled = selectedSheets.length === pendingImportSheets.length;
    $("clearSheetSelection").disabled = selectedSheets.length === 0;

    const list = $("importSheetList");
    list.innerHTML = selectedSheets.length
      ? `<p class="import-muted mapping-help">Select <strong>Map fields</strong> on any worksheet to review or change its column mapping.</p>`
      : `<div class="import-empty-state">Select at least one worksheet to continue.</div>`;

    selectionList.querySelectorAll("[data-sheet-picker]").forEach(input => {
      input.addEventListener("change", () => {
        pendingImportSheets[Number(input.dataset.sheetPicker)].selected = input.checked;
        renderImportWizard();
      });
    });
    selectionList.querySelectorAll("[data-open-mapping]").forEach(button => {
      button.addEventListener("click", () => openFieldMapping(Number(button.dataset.openMapping)));
    });
    $("selectAllSheets").onclick = () => {
      pendingImportSheets.forEach(sheet => { sheet.selected = true; });
      renderImportWizard();
    };
    $("clearSheetSelection").onclick = () => {
      pendingImportSheets.forEach(sheet => { sheet.selected = false; });
      renderImportWizard();
    };
  }

  function renderFieldMappingModal(index) {
    const sheet = pendingImportSheets[index];
    if (!sheet) return;
    activeMappingSheetIndex = index;
    if (!activeMappingDraft || activeMappingDraft.sourceIndex !== index) {
      activeMappingDraft = {
        sourceIndex: index,
        headerIndex: sheet.headerIndex,
        mapping: { ...sheet.mapping }
      };
    }
    const draft = activeMappingDraft;
    const maxHeader = Math.max(0, Math.min(sheet.rows.length - 1, 29));
    const detectedHeader = detectHeaderRow(sheet.rows);
    $("fieldMappingTitle").textContent = `Map fields · ${sheet.name}`;
    $("fieldMappingSubtitle").textContent =
      `${Math.max(0, sheet.rows.length - sheet.headerIndex - 1)} data row(s) · Changes apply only to this worksheet.`;
    $("mappingHeaderRow").innerHTML = Array.from({ length: maxHeader + 1 }, (_, rowIndex) =>
      `<option value="${rowIndex}" ${rowIndex === draft.headerIndex ? "selected" : ""}>Row ${rowIndex + 1}${rowIndex === detectedHeader ? " · auto-detected" : ""}</option>`
    ).join("");
    $("mappingHeaderHint").textContent = `Automatic detection suggests row ${detectedHeader + 1}. You can choose another header row.`;

    const headers = sheet.rows[draft.headerIndex] || [];
    $("mappingFields").innerHTML = IMPORT_FIELDS.map(([field, label]) => {
      const selected = Number(draft.mapping[field] ?? -1);
      const options = [`<option value="-1">Not mapped</option>`, ...headers.map((value, column) =>
        `<option value="${column}" ${selected === column ? "selected" : ""}>${escapeHtml(String(value || `Column ${column + 1}`))} · Column ${column + 1}</option>`
      )].join("");
      return `<label class="mapping-field-control">
        <span>${escapeHtml(label)}${field === "name" ? ' <em>Required</em>' : ""}</span>
        <select data-modal-mapping-field="${field}">${options}</select>
      </label>`;
    }).join("");

    const previewRows = sheet.rows.slice(draft.headerIndex, draft.headerIndex + 4);
    const previewHeaders = previewRows[0] || [];
    $("mappingPreviewCount").textContent = `${Math.max(0, previewRows.length - 1)} sample row(s)`;
    $("mappingPreviewTable").innerHTML = previewRows.length ? `
      <table><thead><tr>${previewHeaders.map((header, column) =>
        `<th>${escapeHtml(String(header || `Column ${column + 1}`))}</th>`).join("")}</tr></thead>
      <tbody>${previewRows.slice(1).map(row => `<tr>${previewHeaders.map((_, column) =>
        `<td>${escapeHtml(String(row[column] ?? ""))}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      : `<p class="import-muted">No sample rows available.</p>`;

    $("fieldMappingModal").hidden = false;
    document.body.classList.add("mapping-dialog-open");
    $("fieldMappingClose").focus();
  }

  function openFieldMapping(index) {
    renderFieldMappingModal(index);
  }

  function closeFieldMapping() {
    $("fieldMappingModal").hidden = true;
    document.body.classList.remove("mapping-dialog-open");
    activeMappingSheetIndex = null;
    activeMappingDraft = null;
  }

  function saveFieldMapping() {
    const index = activeMappingSheetIndex;
    const sheet = pendingImportSheets[index];
    if (!sheet || !activeMappingDraft) return;
    activeMappingDraft.mapping = { ...activeMappingDraft.mapping };
    $("mappingFields").querySelectorAll("[data-modal-mapping-field]").forEach(select => {
      activeMappingDraft.mapping[select.dataset.modalMappingField] = Number(select.value);
    });
    sheet.headerIndex = activeMappingDraft.headerIndex;
    sheet.mapping = { ...activeMappingDraft.mapping };
    closeFieldMapping();
    renderImportWizard();
  }

  $("mappingHeaderRow").addEventListener("change", () => {
    if (activeMappingSheetIndex === null || !activeMappingDraft) return;
    activeMappingDraft.headerIndex = Number($("mappingHeaderRow").value);
    activeMappingDraft.mapping = suggestFieldMapping(
      pendingImportSheets[activeMappingSheetIndex].rows[activeMappingDraft.headerIndex] || []
    );
    renderFieldMappingModal(activeMappingSheetIndex);
  });
  $("fieldMappingSave").addEventListener("click", saveFieldMapping);
  $("fieldMappingClose").addEventListener("click", closeFieldMapping);
  $("fieldMappingCancel").addEventListener("click", closeFieldMapping);
  $("fieldMappingModal").addEventListener("click", event => {
    if (event.target === $("fieldMappingModal")) closeFieldMapping();
  });
  document.addEventListener("keydown", event => {
    if ($("fieldMappingModal").hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeFieldMapping();
    }
  });

  async function buildImportReview() {
    const selected = pendingImportSheets.filter(sheet => sheet.selected);
    if (!selected.length) throw new Error("Select at least one worksheet to review.");

    const validRecords = [];
    const invalidRows = [];
    let sourceRows = 0;
    let processedRows = 0;
    const unmappedNameSheets = selected
      .filter(sheet => !Number.isInteger(Number(sheet.mapping.name)) || Number(sheet.mapping.name) < 0)
      .map(sheet => sheet.name);
    if (unmappedNameSheets.length) {
      const names = unmappedNameSheets.map(name => `“${name}”`).join(", ");
      throw new Error(`Student Name is not mapped in ${unmappedNameSheets.length} worksheet(s): ${names}. Check the highlighted worksheet cards.`);
    }

    for (const sheet of selected) {
      const rows = sheet.rows.slice(sheet.headerIndex + 1);
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const row = rows[rowIndex];
        if (!row.some(value => String(value ?? "").trim() !== "")) continue;
        sourceRows++;
        const get = field => {
          const col = Number(sheet.mapping[field]);
          return Number.isInteger(col) && col >= 0 ? String(row[col] ?? "").trim() : "";
        };
        const name = get("name");
        if (!name) {
          invalidRows.push({ sheet: sheet.name, row: sheet.headerIndex + rowIndex + 2, reason: "Student Name is blank" });
        } else {
          validRecords.push({
            name, fatherName: get("fatherName"), className: get("className"), section: get("section"),
            roll: get("roll"), month: get("month"), tuition: get("tuition"),
            transport: get("transport"), generator: get("generator"), examination: get("examination"),
            annual: get("annual"), previousDues: get("previousDues"), payment: get("payment"), concession: get("concession"),
            __sourceSheetName: sheet.name,
            __sourceRowIndex: sheet.headerIndex + rowIndex + 1
          });
        }
        processedRows++;
        if (processedRows % 400 === 0) {
          setImportProcessing("Preparing import review", `Checked ${processedRows.toLocaleString("en-IN")} rows so far.`);
          await nextPaint();
        }
      }
    }

    if (!sourceRows) throw new Error("No student data rows were found below the selected headers.");
    if (!validRecords.length) throw new Error("No valid student records found. Check the Student Name mapping and source data.");

    return { validRecords, invalidRows, sourceRows, selectedSheetCount: selected.length };
  }

  function renderImportReview() {
    const review = pendingImportReview;
    $("importReviewSummary").innerHTML = `
      <div class="import-stat"><strong>${review.sourceRows}</strong><span>Source rows</span></div>
      <div class="import-stat"><strong>${review.validRecords.length}</strong><span>Ready to import</span></div>
      <div class="import-stat ${review.invalidRows.length ? "invalid" : ""}"><strong>${review.invalidRows.length}</strong><span>Skipped / invalid</span></div>`;
    const columns = [
      ["name", "Student name"], ["className", "Class"], ["roll", "Roll"],
      ["month", "Month"], ["tuition", "Tuition"], ["transport", "Transport"]
    ];
    const rows = review.validRecords.slice(0, 12);
    $("importReviewTable").innerHTML = `
      <table>
        <thead><tr>${columns.map(([, label]) => `<th>${label}</th>`).join("")}</tr></thead>
        <tbody>${rows.map(record => `<tr>${columns.map(([field]) => `<td>${escapeHtml(record[field] || "—")}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>`;
    const more = review.validRecords.length > rows.length
      ? `<p>Showing first ${rows.length} of ${review.validRecords.length} valid records.</p>` : "";
    const issues = review.invalidRows.slice(0, 10);
    $("importReviewIssues").innerHTML = review.invalidRows.length
      ? `<strong>${review.invalidRows.length} row(s) will be skipped:</strong><ul>${issues.map(item =>
          `<li>${escapeHtml(item.sheet)} · row ${item.row}: ${escapeHtml(item.reason)}</li>`
        ).join("")}</ul>${review.invalidRows.length > issues.length ? `<p>And ${review.invalidRows.length - issues.length} more issue(s).</p>` : ""}${more}`
      : `<strong>All ${review.validRecords.length} records passed basic validation.</strong>${more}`;
  }

  function setImportWizardStep(step) {
    importWizardStep = step;
    const configure = step === "configure";
    $("importConfigureStep").hidden = !configure;
    $("importReviewStep").hidden = configure;
    $("importStepLabel").textContent = configure ? "STEP 1 OF 2 · CONFIGURE" : "STEP 2 OF 2 · REVIEW";
    $("importStepDescription").textContent = configure
      ? "Select worksheets, choose the header row and map columns."
      : "Check the mapped records and validation results before importing.";
    $("importContinue").hidden = !configure;
    $("importBack").hidden = configure;
    $("importConfirm").hidden = configure;
    $("importWizardError").textContent = "";
  }

  function closeImportWizard() {
    $("importWizard").classList.remove("open");
    document.body.classList.remove("import-dialog-open");
    pendingImportSheets = [];
    pendingImportReview = null;
    setImportWizardStep("configure");
  }
  $("importCancel").addEventListener("click", closeImportWizard);
  $("importClose").addEventListener("click", closeImportWizard);
  $("importWizard").addEventListener("click", event => {
    if (event.target === $("importWizard")) closeImportWizard();
  });
  $("importContinue").addEventListener("click", async () => {
    $("importContinue").disabled = true;
    try {
      setImportProcessing("Preparing import review", "Validating mapped student rows.");
      await nextPaint();
      pendingImportReview = await buildImportReview();
      renderImportReview();
      setImportWizardStep("review");
      clearImportProcessing();
    } catch (error) {
      clearImportProcessing();
      $("importWizardError").textContent = error.message || "Please check the import settings.";
    } finally {
      $("importContinue").disabled = false;
    }
  });
  $("importBack").addEventListener("click", () => setImportWizardStep("configure"));
  $("importConfirm").addEventListener("click", async () => {
    try {
      if (!pendingImportReview?.validRecords?.length) throw new Error("There are no valid records to import.");
      const concessionIssues = pendingImportReview.validRecords.map(getConcessionPolicyIssue).filter(Boolean);
      if (concessionIssues.length) {
        const examples = concessionIssues.slice(0, 5).map(item => item.student.name + ": tuition ₹" + Number(item.student.tuition || 0).toFixed(2) + ", concession ₹" + Number(item.student.concession || 0).toFixed(2)).join("; ");
        throw new Error(concessionIssues.length + " student concession value(s) exceed tuition fee. Correct the Excel/CSV values and import again. " + examples);
      }
      const paymentIssues = pendingImportReview.validRecords.map(getPaymentPolicyIssue).filter(Boolean);
      const invalidPaymentIssues = paymentIssues.filter(item => !item.isExcess);
      if (invalidPaymentIssues.length) throw new Error(`${invalidPaymentIssues.length} invalid Payment Received value(s). Enter a non-negative number.`);
      const excessPaymentIssues = paymentIssues.filter(item => item.isExcess);
      if (excessPaymentIssues.length && $("paymentExcessPolicy").value === "reject") {
        const examples = excessPaymentIssues.slice(0, 5).map(item => `${item.student.name || "Unnamed student"}: excess ₹${item.excess.toFixed(2)}`).join("; ");
        throw new Error(`${excessPaymentIssues.length} payment amount(s) exceed the amount due. Correct the Excel/CSV values and import again. ${examples}`);
      }
      if (excessPaymentIssues.length && $("paymentExcessPolicy").value === "credit" && !window.confirm(`${excessPaymentIssues.length} payment(s) exceed the amount due. The excess will be shown as advance credit and carried into next month. Continue?`)) return;
      const replaceExisting = records.length > 0;
      const actionLabel = isRemappingImportedSource ? "remap" : "import";
      if (replaceExisting && !window.confirm(
        isRemappingImportedSource
          ? `Apply the updated column mapping and rebuild the current ${records.length} student record(s)?`
          : `Replace the current ${records.length} record(s) with ${pendingImportReview.validRecords.length} imported record(s)?`
      )) {
        return;
      }
      setImportProcessing("Importing student records", "Saving the mapped records and preparing bill previews.");
      await nextPaint();
      records = pendingImportReview.validRecords;
      importedSourceSheets = cloneImportSheets(pendingImportSheets);
      importedSourceWorkbook = pendingImportSheets.find(sheet => sheet.sourceWorkbook)?.sourceWorkbook || null;
      importedSourceFileName = activeImportFileName || importedSourceFileName;
      showSamplePreview = false;
      const importedCount = records.length;
      const skippedCount = pendingImportReview.invalidRows.length;
      const wasRemapping = isRemappingImportedSource;
      updateRemapImportedButton();
      render();
      $("status").textContent = `${importedCount} student record(s) ${wasRemapping ? "updated using the revised mapping" : "imported"}${skippedCount ? ` · ${skippedCount} row(s) skipped` : ""}.`;
      closeImportWizard();
      clearImportProcessing();
    } catch (error) {
      clearImportProcessing();
      $("importWizardError").textContent = error.message || "Could not import the selected data.";
    }
  });

  $("csvFile").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const extension = file.name.split(".").pop().toLowerCase();
      let sheets;
      if (extension === "csv") {
        setImportProcessing("Reading CSV file", "Loading the selected file.");
        await nextPaint();
        const csvText = await file.text();
        setImportProcessing("Processing CSV rows", "Parsing rows and preparing the import wizard.");
        await nextPaint();
        sheets = [{ name: "CSV data", rows: parseCsvRows(csvText) }];
      } else {
        sheets = await parseExcel(file);
      }
      if (!sheets.length) throw new Error("No worksheet data was found in the selected file.");
      setImportProcessing("Opening import setup", "Preparing worksheet selection and field mapping.");
      await nextPaint();
      openImportWizard(sheets, file.name);
      clearImportProcessing();
    } catch (error) {
      finishImportProcessing(error.message || "Could not read this file.");
      alert(error.message || "Could not read this file.");
    } finally { event.target.value = ""; }
  });
  $("printBtn").addEventListener("click", async () => {
    if (lastRequiredFieldIssues.length) {
      const details = lastRequiredFieldIssues.slice(0, 12).map(item => {
        const studentName = String(item.student?.name || `Record ${item.index + 1}`).trim();
        return `• ${studentName}: ${item.missing.join(", ")}`;
      }).join("\n");
      const remaining = lastRequiredFieldIssues.length > 12 ? `\n…and ${lastRequiredFieldIssues.length - 12} more record(s).` : "";
      const message = `${lastRequiredFieldIssues.length} student record(s) have missing required details and will be skipped.\n\n${details}${remaining}\n\nContinue printing bills for the remaining valid students?`;
      if (!window.confirm(message)) return;
    }
    const sourcePages = Array.from($("pages").querySelectorAll(":scope > .page"));
    if (!sourcePages.length) {
      alert("There are no bills to print.");
      return;
    }

    // Open synchronously during the click so mobile browsers do not block it.
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Allow pop-ups for this site to print or save the bills as PDF.");
      return;
    }

    try {
      const printDoc = printWindow.document;
      printDoc.open();
      printDoc.write("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=5,user-scalable=yes\"><title>Demand Bills</title></head><body><main class=\"print-preview-scroll\" aria-label=\"Scrollable A4 bill preview\"></main></body></html>");
      printDoc.close();
      printDoc.documentElement.style.setProperty(
        "--bill-static-text-setting",
        getComputedStyle(document.documentElement).getPropertyValue("--bill-static-text-setting").trim() || "#526174"
      );
      printDoc.documentElement.style.setProperty(
        "--bill-text-font-family",
        getComputedStyle(document.documentElement).getPropertyValue("--bill-text-font-family").trim() || '"DemandSans"'
      );
      printDoc.documentElement.style.setProperty(
        "--bill-text-font-weight",
        getComputedStyle(document.documentElement).getPropertyValue("--bill-text-font-weight").trim() || "600"
      );

      // The print document is opened at about:blank. Give relative font and
      // asset URLs the original application's base URL so they resolve correctly.
      const printBase = printDoc.createElement("base");
      printBase.href = document.baseURI;
      printDoc.head.appendChild(printBase);

      // Reuse the application's styles without serializing executable script.
      // Use swap instead of block: block hides all text until the custom font
      // finishes loading, which caused the Android print tab to show empty
      // bill fields/tables before the fonts became available.
      document.querySelectorAll("head style").forEach(sourceStyle => {
        const style = printDoc.createElement("style");
        style.textContent = (sourceStyle.textContent || "")
          .replace(/font-display\s*:\s*block/gi, "font-display: swap");
        printDoc.head.appendChild(style);
      });
      document.querySelectorAll('head link[rel="stylesheet"]').forEach(sourceLink => {
        const link = printDoc.createElement("link");
        link.rel = "stylesheet";
        link.href = sourceLink.href;
        printDoc.head.appendChild(link);
      });

      const printRules = printDoc.createElement("style");
      printRules.textContent = `
        @page { size: A4 portrait; margin: 0; }
        html, body { margin: 0 !important; padding: 0 !important; width: 210mm !important; min-width: 210mm !important; background: #fff !important; }
        body { display: block !important; }
        .print-preview-scroll { width:100%; min-width:0; overflow-x:auto; overflow-y:visible; -webkit-overflow-scrolling:touch; touch-action:pan-x pan-y pinch-zoom; }
        @media screen {
          html, body { width:100% !important; min-width:0 !important; max-width:100% !important; overflow-x:hidden !important; }
          .print-preview-scroll { width:100%; overflow-x:auto; overscroll-behavior-x:contain; }
          .print-page { margin:12px 0 !important; }
        }
        @media print {
          html, body { width:210mm !important; min-width:210mm !important; max-width:none !important; overflow:visible !important; }
          .print-preview-scroll { width:auto !important; overflow:visible !important; }
        }
        .print-page {
          display: block !important; position: relative !important;
          width: 210mm !important; height: 297mm !important;
          margin: 0 !important; padding: 4mm !important;
          box-sizing: border-box !important; overflow: hidden !important;
          background: #fff !important; box-shadow: none !important;
          break-after: page; page-break-after: always;
          break-inside: avoid; page-break-inside: avoid;
        }
        .print-page:last-child { break-after: auto; page-break-after: auto; }
        .print-page > .page {
          display: grid !important; position: relative !important;
          width: 202mm !important; height: 289mm !important;
          min-height: 289mm !important; max-height: 289mm !important;
          margin: 0 !important; padding: 2mm !important; gap: 4mm !important;
          box-sizing: border-box !important; overflow: hidden !important;
          border: 0 !important; box-shadow: none !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          grid-template-rows: repeat(2, minmax(0, 1fr)) !important;
          break-inside: avoid !important; page-break-inside: avoid !important;
          break-after: auto !important; page-break-after: auto !important;
        }
        .print-page .bill { break-inside: avoid !important; page-break-inside: avoid !important; }
        .print-page .bill.empty-slot { visibility: hidden !important; }
        /*
         * Print bill allocation:
         * The bill fills its grid cell. The fee table takes the flexible
         * middle space, while the payment/QR area is a fixed bottom zone.
         * This keeps QR and signatures at the bottom for every fee-row count.
         */
        .print-page .bill {
          display:flex !important;
          flex-direction:column !important;
          height:100% !important;
          min-height:0 !important;
          box-sizing:border-box !important;
          overflow:hidden !important;
        }
        .print-page .bill .school-head,
        .print-page .bill .student-info {
          flex:0 0 auto !important;
        }
        .print-page .bill .fee-table {
          display:table !important;
          flex:1 1 0% !important;
          width:100% !important;
          height:0 !important;
          min-height:0 !important;
          margin:0 !important;
        }
        .print-page .bill .fee-table tbody tr.flex-space {
          height:auto !important;
          min-height:0 !important;
        }
        .print-page .bill .fee-table tbody tr.flex-space > td {
          border-top:0 !important;
          border-bottom:0 !important;
          padding-top:0 !important;
          padding-bottom:0 !important;
        }
        .print-page .bill .bill-bottom-area {
          display:flex !important;
          flex:0 0 auto !important;
          align-items:stretch !important;
          justify-content:space-between !important;
          width:100% !important;
          min-height:9mm !important;
          height:auto !important;
          margin:0 !important;
          box-sizing:border-box !important;
        }
        .print-page .bill .bill-bottom-area.has-upi-qr {
          flex-basis:calc(var(--upi-qr-size, 22mm) + 5mm) !important;
          min-height:calc(var(--upi-qr-size, 22mm) + 5mm) !important;
          height:calc(var(--upi-qr-size, 22mm) + 5mm) !important;
          max-height:none !important;
          overflow:visible !important;
        }
        .print-page .bill .bill-bottom-left {
          display:flex !important;
          flex:1 1 auto !important;
          flex-direction:column !important;
          justify-content:space-between !important;
          align-items:stretch !important;
          width:auto !important;
          min-width:0 !important;
          height:100% !important;
          min-height:0 !important;
        }
        .print-page .bill .bill-bottom-left .pay-line {
          display:flex !important;
          flex:0 0 auto !important;
          flex-direction:column !important;
          align-items:flex-start !important;
          width:100% !important;
          max-width:100% !important;
          min-width:0 !important;
          min-height:0 !important;
          margin:0 !important;
          white-space:normal !important;
          line-height:1.12 !important;
        }
        .print-page .bill .bill-bottom-left .pay-line-label,
        .print-page .bill .bill-bottom-left .pay-line-deadline {
          display:block !important;
          width:100% !important;
          white-space:normal !important;
        }
        .print-page .bill .bill-bottom-left .pay-blank {
          display:inline !important;
          white-space:normal !important;
          border:0 !important;
        }
        .print-page .bill .bill-bottom-left .bill-footer {
          display:flex !important;
          flex:0 0 auto !important;
          width:100% !important;
          min-height:8mm !important;
          height:auto !important;
          max-height:none !important;
          margin:auto 0 0 !important;
          align-items:flex-end !important;
          overflow:visible !important;
        }
        .print-page .bill .bill-bottom-left .bill-footer-main {
          display:flex !important;
          flex:1 1 auto !important;
          width:100% !important;
          min-width:0 !important;
          min-height:8mm !important;
          height:auto !important;
          align-items:flex-end !important;
          justify-content:space-between !important;
          gap:2mm !important;
          padding:0 1mm 1mm 0 !important;
          box-sizing:border-box !important;
        }
        .print-page .bill .bill-bottom-left .signature {
          flex:0 1 42% !important;
          width:auto !important;
          min-width:0 !important;
          max-width:42% !important;
          text-align:center !important;
          white-space:nowrap !important;
        }
        .print-page .bill .bill-bottom-area > .upi-payment {
          position:static !important;
          display:flex !important;
          flex:0 0 auto !important;
          flex-direction:column !important;
          align-items:center !important;
          align-self:flex-end !important;
          gap:0.8mm !important;
          width:var(--upi-qr-size, 22mm) !important;
          max-width:var(--upi-qr-size, 22mm) !important;
          min-width:0 !important;
          height:auto !important;
          overflow:visible !important;
          margin:0 !important;
        }
        .print-page .bill .bill-bottom-area > .upi-payment .upi-payment-label {
          display:block !important;
          flex:0 0 auto !important;
          width:100% !important;
          max-width:100% !important;
          text-align:center !important;
          white-space:normal !important;
          overflow-wrap:anywhere !important;
          font-size:6pt !important;
          line-height:1.1 !important;
        }
        .print-page .bill .bill-bottom-area > .upi-payment .upi-payment-code {
          display:grid !important;
          flex:0 0 var(--upi-qr-size, 22mm) !important;
          place-items:center !important;
          width:var(--upi-qr-size, 22mm) !important;
          height:var(--upi-qr-size, 22mm) !important;
          background:#fff !important;
        }
        .print-page .bill .upi-payment-code img {
          display:block !important;
          width:100% !important;
          height:100% !important;
          object-fit:contain !important;
          image-rendering:pixelated !important;
        }
        @media screen {
          html, body { width: 100% !important; min-width: 0 !important; background: #e5e7eb !important; }
          .print-page { margin: 12px auto !important; box-shadow: 0 2px 12px #0002 !important; }
        }
        @media print {
          html, body { width: 210mm !important; min-width: 210mm !important; background: #fff !important; }
          /* The bill has exactly two metadata fields: Date and Month.
             Override the legacy three-column print rule copied from bill-layout.css. */
          .print-page .bill .redesign-period-row {
            display: grid !important;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
            column-gap: 4mm !important;
            align-items: center !important;
          }
          .print-page .bill .redesign-period-row > span {
            min-width: 0 !important;
            white-space: nowrap !important;
          }
          .print-page .bill .redesign-period-row > span:first-child { text-align: left !important; }
          .print-page .bill .redesign-period-row > span:last-child { text-align: right !important; }
          /* The copied application print CSS hides all direct body children.
             Keep the isolated preview container visible in the print tree. */
          body > main.print-preview-scroll:not(.toolbar):not(#pages):not(#importWizard) {
            display: block !important;
            visibility: visible !important;
          }
          /* The application's copied print CSS hides every direct body child
             except #pages. Our isolated print document uses .print-page
             wrappers, so explicitly keep those wrappers in the print tree. */
          html body > section.print-page:not(#pages):not(#importWizard),
          html body > .print-preview-scroll > section.print-page:not(#pages):not(#importWizard) {
            display: block !important; visibility: visible !important;
          }
          .print-page { margin: 0 !important; box-shadow: none !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `;
      printDoc.head.appendChild(printRules);

      // Keep the translucent table bands identical in the isolated print window.
      // The application has late-loaded styles outside <head>; those are not
      // copied by the style-copy loop above, so define the print treatment here.
      const printBandFix = printDoc.createElement("style");
      printBandFix.textContent = `
        .print-page .bill .redesign-fee-table > thead > tr > th,
        .print-page .bill .redesign-fee-table > tfoot > tr > td,
        .print-page .bill .redesign-fee-table > tfoot > tr.summary-row > td,
        .print-page .bill .redesign-fee-table > tfoot > tr.net-payable-row > td {
          background: rgba(234, 236, 241, 0.7) !important;
          background-color: rgba(234, 236, 241, 0.7) !important;
          background-image: none !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .print-page .bill .redesign-fee-table > thead,
        .print-page .bill .redesign-fee-table > tfoot {
          background: transparent !important;
          background-color: transparent !important;
        }
      `;
      printDoc.head.appendChild(printBandFix);

      const previewScroller = printDoc.querySelector(".print-preview-scroll");
      sourcePages.forEach((sourcePage, index) => {
        const wrapper = printDoc.createElement("section");
        wrapper.className = "print-page";
        wrapper.setAttribute("aria-label", `A4 page ${index + 1}`);
        const clonedPage = printDoc.importNode(sourcePage, true);

        // Canvas pixels are not copied by importNode/cloneNode. QRCode.js
        // renders each UPI QR into a canvas, so the cloned print document
        // otherwise contains an empty QR box even though the on-screen bill
        // preview looks correct. Convert the rendered source QR into a
        // portable PNG image in the print document.
        const sourceQrNodes = sourcePage.querySelectorAll(".upi-payment-code");
        const clonedQrNodes = clonedPage.querySelectorAll(".upi-payment-code");
        sourceQrNodes.forEach((sourceQr, qrIndex) => {
          const targetQr = clonedQrNodes[qrIndex];
          if (!targetQr) return;

          const sourceCanvas = sourceQr.querySelector("canvas");
          const sourceImage = sourceQr.querySelector("img");
          let imageUrl = "";
          try {
            if (sourceCanvas && sourceCanvas.width && sourceCanvas.height) {
              imageUrl = sourceCanvas.toDataURL("image/png");
            } else if (sourceImage?.src) {
              imageUrl = sourceImage.src;
            }
          } catch (error) {
            console.warn("Could not copy UPI QR into print document:", error);
          }

          if (imageUrl) {
            targetQr.replaceChildren();
            const qrImage = printDoc.createElement("img");
            qrImage.src = imageUrl;
            qrImage.alt = "UPI payment QR code";
            qrImage.width = 256;
            qrImage.height = 256;
            qrImage.style.cssText = "display:block;width:100%;height:100%;object-fit:contain;image-rendering:pixelated;";
            targetQr.appendChild(qrImage);
          }
        });

        wrapper.appendChild(clonedPage);
        previewScroller.appendChild(wrapper);
      });

      // Wait for copied external stylesheets before checking fonts. Otherwise
      // Android can open the print UI while the print document is still using
      // its unstyled/skeleton layout.
      await Promise.all(Array.from(printDoc.querySelectorAll('link[rel="stylesheet"]')).map(link => {
        if (link.sheet) return Promise.resolve();
        return new Promise(resolve => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            link.removeEventListener("load", finish);
            link.removeEventListener("error", finish);
            printWindow.clearTimeout(timeoutId);
            resolve();
          };
          const timeoutId = printWindow.setTimeout(finish, 15000);
          link.addEventListener("load", finish, { once: true });
          link.addEventListener("error", finish, { once: true });
        });
      }));

      // Wait for fonts and all bill images before opening Android's print UI.
      try { await printDoc.fonts?.ready; } catch (_) {}
      await Promise.all(Array.from(printDoc.images).map(image => {
        if (image.complete) return Promise.resolve();
        return new Promise(resolve => {
          const finish = () => resolve();
          image.addEventListener("load", finish, { once: true });
          image.addEventListener("error", finish, { once: true });
          printWindow.setTimeout(finish, 10000);
        });
      }));
      await new Promise(resolve => printWindow.requestAnimationFrame(() =>
        printWindow.requestAnimationFrame(resolve)
      ));
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      console.error("Demand Bill print failed:", error);
      alert("The print document could not be prepared. Please try again.");
      printWindow.close();
    }
  });
  $("clearBtn").addEventListener("click", () => {
    records = [];
    importedSourceSheets = [];
    importedSourceFileName = "";
    activeImportFileName = "";
    isRemappingImportedSource = false;
    showSamplePreview = true;
    updateRemapImportedButton();
    render();
    $("status").textContent = "Imported student data cleared.";
  });
  $("staticTextColor").addEventListener("input", event => {
    applyStaticTextColor(event.target.value);
    saveAppSettings();
  });
  $("staticTextColor").addEventListener("change", () => { saveAppSettings(); });
  $("billFontFamily").addEventListener("change", () => {
    const value = $("billFontFamily").value;
    if (value.startsWith("google:") && googleFontStylesheet) {
      applyBillFontFamily(value.slice(7));
    } else if (value.startsWith("uploaded:")) {
      const font = uploadedBillFonts.find(item => item.id === value.slice(9));
      if (font) activateUploadedBillFont(font);
    } else {
      applyBillFontFamily(value);
      savedAppSettings.uploadedBillFontId = "";
      savedAppSettings.googleFontCssUrl = "";
      $("googleFontCssUrl").value = "";
      $("googleFontStatus").textContent = "Using " + value + ".";
      const googleLink = $("googleBillFontStylesheet");
      if (googleLink) googleLink.remove();
      googleFontStylesheet = null;
    }
    savedAppSettings.billFontFamily = getComputedStyle(document.documentElement).getPropertyValue("--bill-text-font-family").replace(/^["']|["']$/g, "") || value;
    if (value.startsWith("google:")) savedAppSettings.googleFontCssUrl = googleFontStylesheet || savedAppSettings.googleFontCssUrl;
    saveAppSettings();
    render();
  });
  $("billFontWeight").addEventListener("change", () => {
    applyBillFontWeight($("billFontWeight").value);
    saveAppSettings();
    render();
  });
  $("applyGoogleFontBtn").addEventListener("click", async () => {
    $("applyGoogleFontBtn").disabled = true;
    try {
      await loadGoogleFontCss($("googleFontCssUrl").value);
      render();
    } catch (error) {
      $("googleFontStatus").textContent = error.message || "Could not load Google Font.";
    } finally {
      $("applyGoogleFontBtn").disabled = false;
    }
  });
  $("billCustomFontFiles").addEventListener("change", event => {
    handleUploadedBillFonts(event.target.files);
  });
  $("uploadedBillFont").addEventListener("change", () => {
    const font = uploadedBillFonts.find(item => item.id === $("uploadedBillFont").value);
    if (!font) return;
    activateUploadedBillFont(font);
    savedAppSettings.uploadedBillFontId = font.id;
    savedAppSettings.billFontFamily = font.family;
    saveAppSettings();
    render();
  });
  $("removeUploadedBillFontBtn").addEventListener("click", async () => {
    const id = $("uploadedBillFont").value;
    const font = uploadedBillFonts.find(item => item.id === id);
    if (!font) return;
    try {
      await deleteUploadedBillFont(id);
      const url = uploadedBillFontUrls.get(id);
      if (url) URL.revokeObjectURL(url);
      uploadedBillFontUrls.delete(id);
      uploadedBillFonts = uploadedBillFonts.filter(item => item.id !== id);
      if (savedAppSettings.uploadedBillFontId === id) {
        savedAppSettings.uploadedBillFontId = "";
        savedAppSettings.billFontFamily = "DemandSans";
        applyBillFontFamily("DemandSans");
      }
      renderUploadedBillFontOptions();
      saveAppSettings();
      render();
      $("googleFontStatus").textContent = "Uploaded font removed.";
    } catch (error) {
      $("googleFontStatus").textContent = error.message || "Could not remove uploaded font.";
    }
  });
  $("showCopyDesignation").addEventListener("change", () => {
    const field = $("copyDesignationTextField");
    if (field) field.hidden = !$("showCopyDesignation").checked;
    saveAppSettings();
    render();
  });
  $("copyDesignationText").addEventListener("input", () => { saveAppSettings(); });
  $("copyDesignationText").addEventListener("change", () => { saveAppSettings(); render(); });

  $("billDate").addEventListener("change", () => { saveAppSettings(); render(); });
  $("billingMonth").addEventListener("change", () => { saveAppSettings(); render(); });
  $("dueDate").addEventListener("change", () => { saveAppSettings(); render(); });
  $("emptyAmountMode").addEventListener("change", () => { saveAppSettings(); render(); });
  $("zeroDisplayMode").addEventListener("change", () => { saveAppSettings(); render(); });
  $("showTotalValue").addEventListener("change", () => { saveAppSettings(); render(); });
  $("demandBillGenerationMode").addEventListener("change", () => { saveAppSettings(); render(); });
  $("showOnlyAvailableFees").addEventListener("change", () => { saveAppSettings(); render(); });
  $("hideZeroFeeItems").addEventListener("change", () => { saveAppSettings(); render(); });
  $("addExtraFeeBtn").addEventListener("click", () => {
    extraFeeItems.push({ label: "", amount: "" });
    renderExtraFeeRows();
    saveAppSettings();
  });
  $("extraFeeRows").addEventListener("input", event => {
    const labelIndex = event.target.dataset.extraFeeLabel;
    const amountIndex = event.target.dataset.extraFeeAmount;
    if (labelIndex !== undefined) extraFeeItems[Number(labelIndex)].label = event.target.value;
    if (amountIndex !== undefined) extraFeeItems[Number(amountIndex)].amount = event.target.value;
    if (labelIndex !== undefined || amountIndex !== undefined) scheduleExtraFeeUpdate();
  });
  $("extraFeeRows").addEventListener("change", event => {
    if (event.target.dataset.extraFeeLabel !== undefined || event.target.dataset.extraFeeAmount !== undefined) {
      flushExtraFeeUpdate();
    }
  });
  $("extraFeeRows").addEventListener("click", event => {
    const index = event.target.dataset.removeExtraFee;
    if (index === undefined) return;
    extraFeeItems.splice(Number(index), 1);
    renderExtraFeeRows();
    flushExtraFeeUpdate();
  });
  $("classFilter")?.addEventListener("change", event => {
    selectedClassFilter = event.target.value || "all";
    render();
  });
  $("sampleCount").addEventListener("change", () => { saveAppSettings(); render(); });
  $("studentDetailsLayout")?.addEventListener("change", () => { saveAppSettings(); render(); });
  $("paymentExcessPolicy")?.addEventListener("change", () => { saveAppSettings(); render(); });
  $("concessionDisplayMode")?.addEventListener("change", () => { saveAppSettings(); render(); });
  ["requireFatherName", "requireClassName", "requireSection", "requireRoll"].forEach(id => {
    $(id)?.addEventListener("change", () => { saveAppSettings(); render(); });
  });
  hydrateUpiSettings();
  $("upiPayloadMode").addEventListener("change", () => {
    updateUpiPayloadModeUI();
    persistUpiSettings();
  });
  ["enableUpiQr", "upiIdInput", "upiPayeeInput", "upiQrSize", "upiIncludeAmount", "upiIncludePayee", "upiMerchantCode", "upiMode", "upiPurpose", "upiRefUrl", "upiExtraMeta", "upiIncludeReference", "upiIncludeStudent", "upiIncludeRoll", "upiIncludeMonth", "upiLabelMode", "upiQrLabel"].forEach(id => {
    if (id === "upiIdInput") $(id).addEventListener("input", updateUpiVpaHint);
    $(id).addEventListener("change", () => { if (id === "upiLabelMode") updateUpiLabelModeUI(); persistUpiSettings(); });
  });
  $("upiPayloadMode").addEventListener("change", () => { updateUpiPayloadModeUI(); persistUpiSettings(); });
  $("upiImportPayload").addEventListener("change", applyImportedUpiPayload);
  $("upiImportPayload").addEventListener("paste", () => setTimeout(applyImportedUpiPayload, 0));
  $("upiQrImageInput").addEventListener("change", async event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type || !["image/png", "image/jpeg", "image/webp"].includes(file.type.toLowerCase())) {
      $("upiImportStatus").textContent = "Unsupported image. Choose a PNG, JPG or WebP file.";
      event.target.value = "";
      return;
    }
    if (typeof window.jsQR !== "function") {
      $("upiImportStatus").textContent = "QR image reader is unavailable. Connect to the internet once, reload the app and try again.";
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas is unavailable.");
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const result = window.jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" });
        if (!result || !result.data) {
          $("upiImportStatus").textContent = "No readable QR code found in this image. Try a clearer, uncropped image.";
          return;
        }
        $("upiImportPayload").value = result.data;
        $("enableUpiQr").checked = true;
        applyImportedUpiPayload();
        persistUpiSettings();
        $("upiImportStatus").textContent = "QR image decoded. UPI details/content loaded into the manual field.";
      } catch (error) {
        $("upiImportStatus").textContent = "Could not read this image. Try another image file.";
      } finally {
        URL.revokeObjectURL(objectUrl);
        event.target.value = "";
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      event.target.value = "";
      $("upiImportStatus").textContent = "The selected image could not be opened.";
    };
    image.src = objectUrl;
  });
  $("pasteUpiImportPayloadBtn").addEventListener("click", async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") throw new Error("Clipboard read is unavailable.");
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { $("upiImportStatus").textContent = "Clipboard is empty."; return; }
      $("upiImportPayload").value = text.slice(0, 3000);
      applyImportedUpiPayload();
      $("upiImportStatus").textContent = "Clipboard data pasted and checked.";
    } catch (_) {
      $("upiImportStatus").textContent = "Paste access was blocked. Use Ctrl+V or long-press inside the text area.";
      $("upiImportPayload").focus();
    }
  });
  $("copyUpiGeneratedPayloadBtn").addEventListener("click", async () => {
    const value = $("upiGeneratedPayloadText").value.trim();
    if (!value || value.startsWith("No QR")) return;
    try { await navigator.clipboard.writeText(value); $("upiGeneratedPayloadStatus").textContent = "Payment payload copied."; }
    catch (_) { $("upiGeneratedPayloadStatus").textContent = "Copy unavailable; select and copy the text manually."; }
  });
  $("previewDemoBtn").addEventListener("click", () => {
    if (showSamplePreview) return;
    showSamplePreview = true;
    render();
  });
  $("previewRealBtn").addEventListener("click", () => {
    if (!records.length || !showSamplePreview) return;
    showSamplePreview = false;
    render();
  });
  const STUDENT_TEMPLATE_HEADERS = [
    "name", "class", "section", "roll", "month", "tuition", "transport",
    "generator", "examination", "annual", "previousDues", "payment", "concession"
  ];
  // Each worksheet represents one school class. Different rows deliberately
  // exercise concessions, previous dues, blank values, zero values and fee mixes.
  const STUDENT_TEMPLATE_SHEETS = [
    {
      name: "Class 1",
      rows: [
        ["Aarav Kumar", 1, "A", 1, "April", 600, 0, 0, 100, 300, 0, "", 0],
        ["Ananya Singh", 1, "A", 2, "April", 600, 150, 0, 100, 300, 200, "", 100],
        ["Rohan Kumar", 1, "B", 3, "April", 600, "", "", 0, 0, 0, "", 50]
      ]
    },
    {
      name: "Class 2",
      rows: [
        ["Priya Kumari", 2, "A", 1, "April", 650, 150, 50, 100, 350, 0, "", 150],
        ["Aditya Raj", 2, "A", 2, "April", 650, 0, 50, 100, 350, 250, "", 0],
        ["Sana Parveen", 2, "B", 3, "April", 650, "", 0, "", 0, 0, "", 75]
      ]
    },
    {
      name: "Class 3",
      rows: [
        ["Rahul Kumar", 3, "A", 1, "April", 700, 200, 50, 100, 400, 150, "", 100],
        ["Neha Kumari", 3, "A", 2, "April", 700, 200, 50, 100, 400, 0, "", 0],
        ["Vivek Singh", 3, "B", 3, "April", 700, 0, 0, 0, 0, 500, "", 200]
      ]
    },
    {
      name: "Class 4",
      rows: [
        ["Kajal Kumari", 4, "A", 1, "April", 750, 250, 60, 120, 450, 300, "", 200],
        ["Aman Raj", 4, "A", 2, "April", 750, 250, 60, 120, 450, 0, "", 50],
        ["Isha Singh", 4, "B", 3, "April", 750, "", 60, "", 450, 100, "", 0]
      ]
    },
    {
      name: "Class 5",
      rows: [
        ["Saurav Kumar", 5, "A", 1, "April", 800, 300, 50, 100, 500, 0, "", 100],
        ["Pooja Kumari", 5, "A", 2, "April", 800, 300, 50, 100, 500, 600, "", 250],
        ["Mohit Raj", 5, "B", 3, "April", 800, 0, 0, 0, 0, 0, "", 0]
      ]
    },
    {
      name: "Class 6",
      rows: [
        ["Simran Kumari", 6, "A", 1, "April", 900, 350, 75, 150, 600, 400, "", 300],
        ["Deepak Kumar", 6, "A", 2, "April", 900, 350, 75, 150, 600, 0, "", 0],
        ["Nisha Singh", 6, "B", 3, "April", 900, "", 75, 150, "", 250, "", 125]
      ]
    }
  ];
  const STUDENT_TEMPLATE_ROWS = STUDENT_TEMPLATE_SHEETS.flatMap(sheet => sheet.rows);

  $("downloadNextMonthXlsxBtn")?.addEventListener("click", async () => {
    const button = $("downloadNextMonthXlsxBtn");
    if (!records.length) { alert("Import student records and generate bills before exporting the next month file."); return; }
    const currentMonth = $("billingMonth").value;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(currentMonth)) {
      alert("Select a valid billing month before exporting the next month file.");
      return;
    }
    const paymentIssues = records.map(getPaymentPolicyIssue).filter(Boolean);
    const blockingPaymentIssues = paymentIssues.filter(item => !item.isExcess || $("paymentExcessPolicy").value === "reject");
    if (blockingPaymentIssues.length) {
      alert(`${blockingPaymentIssues.length} student payment value(s) are invalid or exceed the bill amount. Correct these values before exporting next month.`);
      return;
    }
    const creditRecords = records.filter(student => getStudentBillTotal(student) < 0);
    if (creditRecords.length && !window.confirm(`${creditRecords.length} student(s) have advance credit. Their credit will be carried forward as a negative Previous Dues amount. Continue?`)) return;
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing Excel…";
    try {
      const XLSX = await loadXlsxLibrary();
      const [year, month] = currentMonth.split("-").map(Number);
      const nextDate = new Date(year, month, 1);
      const nextMonth = nextDate.toLocaleDateString("en-IN", { month: "long" });
      const nextMonthCode = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
      const outputWorkbook = importedSourceWorkbook || XLSX.utils.book_new();
      const selectedSheets = importedSourceSheets.filter(sheet => sheet.selected !== false);
      if (!selectedSheets.length) throw new Error("No imported worksheets are available for export.");
      if (!importedSourceWorkbook) {
        selectedSheets.forEach(sourceSheet => {
          const worksheet = XLSX.utils.aoa_to_sheet(sourceSheet.rows);
          XLSX.utils.book_append_sheet(outputWorkbook, worksheet, sourceSheet.name.slice(0, 31));
        });
      }
      const recordsBySheet = new Map();
      records.forEach(student => {
        if (!student.__sourceSheetName) return;
        if (!recordsBySheet.has(student.__sourceSheetName)) recordsBySheet.set(student.__sourceSheetName, []);
        recordsBySheet.get(student.__sourceSheetName).push(student);
      });
      let exportedCount = 0;
      selectedSheets.forEach(sourceSheet => {
        const worksheet = outputWorkbook.Sheets[sourceSheet.name];
        if (!worksheet) throw new Error(`Worksheet “${sourceSheet.name}” is missing from the imported workbook.`);
        const headerIndex = Number.isInteger(sourceSheet.headerIndex) ? sourceSheet.headerIndex : 0;
        const headerRow = [...(sourceSheet.rows[headerIndex] || [])];
        const mapping = sourceSheet.mapping || {};
        const normalize = value => String(value ?? "").trim().toLowerCase().replace(/[\\s_\\-().\\']/g, "");
        const aliases = {
          month: ["month","tuitionmonth","feemonth"], className: ["class","classname","standard","grade"],
          roll: ["roll","rollno","rollnumber"], name: ["name","studentname","studentsname","pupilname"],
          tuition: ["tuition","tuitionfee"], transport: ["transport","transportcharge","transportfee"],
          previousDues: ["previousdues","previousdue","dues","balance"],
          payment: ["payment","paymentreceived","paid","amountpaid"],
          concession: ["concession","discount","deduction","feeconcession","scholarship"]
        };
        const columns = {};
        Object.entries(aliases).forEach(([field, names]) => {
          let column = Number.isInteger(Number(mapping[field])) && Number(mapping[field]) >= 0
            ? Number(mapping[field]) : headerRow.findIndex(value => names.includes(normalize(value)));
          if (column < 0) { column = headerRow.length; headerRow.push(field); }
          columns[field] = column;
        });
        const writeCell = (rowIndex, columnIndex, value) => {
          const address = XLSX.utils.encode_cell({ r: rowIndex, c: columnIndex });
          const existing = worksheet[address] || {};
          worksheet[address] = value === "" || value === null || value === undefined
            ? { ...existing, t: "s", v: "" }
            : (typeof value === "number" && Number.isFinite(value)
              ? { ...existing, t: "n", v: value }
              : { ...existing, t: "s", v: String(value) });
        };
        Object.entries(columns).forEach(([field, column]) => writeCell(headerIndex, column, headerRow[column] || field));
        (recordsBySheet.get(sourceSheet.name) || []).forEach(student => {
          const rowIndex = Number(student.__sourceRowIndex);
          if (!Number.isInteger(rowIndex) || rowIndex <= headerIndex) return;
          writeCell(rowIndex, columns.month, nextMonth);
          writeCell(rowIndex, columns.className, student.className || "");
          writeCell(rowIndex, columns.roll, student.roll || "");
          writeCell(rowIndex, columns.name, student.name || "");
          writeCell(rowIndex, columns.tuition, student.tuition ?? "");
          writeCell(rowIndex, columns.transport, student.transport ?? "");
          writeCell(rowIndex, columns.previousDues, Number(getStudentBillTotal(student).toFixed(2)));
          writeCell(rowIndex, columns.payment, "");
          writeCell(rowIndex, columns.concession, "");
          exportedCount++;
        });
        const range = worksheet["!ref"] ? XLSX.utils.decode_range(worksheet["!ref"]) : { s: { r: 0, c: 0 }, e: { r: headerIndex, c: headerRow.length - 1 } };
        range.e.c = Math.max(range.e.c, ...Object.values(columns));
        worksheet["!ref"] = XLSX.utils.encode_range(range);
      });
      XLSX.writeFile(outputWorkbook, `demand-bills-${nextMonthCode}.xlsx`);
      $("status").textContent = `Next month Excel prepared with ${selectedSheets.length} worksheet(s) and ${exportedCount} student(s). Balances carried forward; payment and concession blank.`;
    } catch (error) {
      alert(error?.message || "Could not create the next month Excel file.");
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  });

  $("sampleBtn").addEventListener("click", () => {
    const csv = [STUDENT_TEMPLATE_HEADERS.join(","),
      ...STUDENT_TEMPLATE_ROWS.map(row => row.map(value => {
        const text = String(value ?? "");
        return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
      }).join(","))
    ].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "demand-bill-template.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $("sampleXlsxBtn")?.addEventListener("click", async () => {
    const button = $("sampleXlsxBtn");
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing Excel…";
    try {
      const XLSX = await loadXlsxLibrary();
      const workbook = XLSX.utils.book_new();
      STUDENT_TEMPLATE_SHEETS.forEach(sheet => {
        const worksheet = XLSX.utils.aoa_to_sheet([STUDENT_TEMPLATE_HEADERS, ...sheet.rows]);
        worksheet["!cols"] = STUDENT_TEMPLATE_HEADERS.map(header => ({ wch: Math.max(13, header.length + 2) }));
        XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name);
      });
      XLSX.writeFile(workbook, "demand-bill-template.xlsx");
    } catch (error) {
      alert(error?.message || "Could not create the Excel template.");
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  });
  hydrateAppSettings();
  initializeBillFonts();
  renderExtraFeeRows();
  render();


  // Current-version four-tab navigation is preserved.
  const tabLinks = [...document.querySelectorAll(".bottom-tabs [data-tab]")];
  const tabPanels = [...document.querySelectorAll("[data-tab-panel]")];
  function activateTab(tab, { updateUrl = false } = {}) {
    const active = tabPanels.some(panel => panel.dataset.tabPanel === tab) ? tab : "preview";
    tabPanels.forEach(panel => {
      const visible = panel.dataset.tabPanel === active;
      panel.hidden = !visible;
      panel.classList.toggle("is-active", visible);
    });
    tabLinks.forEach(link => {
      if (link.dataset.tab === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (updateUrl && location.hash !== `#${active}`) history.pushState({ tab: active }, "", `#${active}`);
  }
  function activateScreen(screen, { updateUrl = false } = {}) {
    const tab = screen === "settings" ? "more" : (screen === "bills" ? "preview" : screen);
    activateTab(tab, { updateUrl });
  }
  tabLinks.forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    activateTab(link.dataset.tab, { updateUrl: true });
  }));
  window.addEventListener("hashchange", () => activateTab(location.hash.slice(1)));
  window.addEventListener("popstate", () => activateTab(location.hash.slice(1)));
  const initialTab = location.hash.slice(1);
  activateTab(initialTab);
  if (!tabPanels.some(panel => panel.dataset.tabPanel === initialTab)) {
    history.replaceState({ tab: "preview" }, "", "#preview");
  }

  // Printing is bound directly to the current version's Print / Save PDF button.

  $("remapImportedFileBtn")?.addEventListener("click", () => {
    if (!importedSourceSheets.length) return;
    const sheets = cloneImportSheets(importedSourceSheets);
    openImportWizard(sheets, importedSourceFileName || "Previously imported file", { remap: true });
  });

  // Quick settings modal mirrors canonical settings controls; it never maintains a second source of truth.
  const quickModal = $("quickSettingsModal");
  const quickOpen = $("quickSettingsOpen");
  const quickClose = $("quickSettingsClose");
  const quickDone = $("quickSettingsDone");
  const quickPairs = [
    ["quickBillDate", "billDate"],
    ["quickBillingMonth", "billingMonth"],
    ["quickDueDate", "dueDate"],
    ["quickDemandBillGenerationMode", "demandBillGenerationMode"],
    ["quickHideZeroFeeItems", "hideZeroFeeItems"],
    ["quickShowTotalValue", "showTotalValue"]
  ];
  function syncQuickSettingsFromMain() {
    quickPairs.forEach(([quickId, mainId]) => {
      const quick = $(quickId), main = $(mainId);
      if (!quick || !main) return;
      if (main.type === "checkbox") quick.checked = main.checked;
      else quick.value = main.value;
    });
  }
  function closeQuickSettings(restoreFocus = true) {
    if (!quickModal) return;
    quickModal.hidden = true;
    document.body.classList.remove("quick-settings-open");
    if (restoreFocus) quickOpen?.focus();
  }
  function openQuickSettings() {
    syncQuickSettingsFromMain();
    quickModal.hidden = false;
    document.body.classList.add("quick-settings-open");
    quickClose?.focus();
  }
  function applyQuickSetting(quickId, mainId) {
    const quick = $(quickId), main = $(mainId);
    if (!quick || !main) return;
    if (main.type === "checkbox") main.checked = quick.checked;
    else main.value = quick.value;
    main.dispatchEvent(new Event("change", { bubbles: true }));
  }
  quickPairs.forEach(([quickId, mainId]) => {
    $(quickId)?.addEventListener("change", () => applyQuickSetting(quickId, mainId));
  });
  quickOpen?.addEventListener("click", openQuickSettings);
  quickClose?.addEventListener("click", () => closeQuickSettings());
  quickDone?.addEventListener("click", () => closeQuickSettings());
  quickModal?.addEventListener("click", event => {
    if (event.target === quickModal) closeQuickSettings();
  });
  document.addEventListener("keydown", event => {
    if (!quickModal || quickModal.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeQuickSettings();
    }
    if (event.key === "Tab") {
      const focusable = [...quickModal.querySelectorAll("button,input,select,[tabindex]:not([tabindex='-1'])")]
        .filter(element => !element.disabled && element.getClientRects().length);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

})();
