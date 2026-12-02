(function () {
  const STAFF_KEY = "rental-checkin-staff-v1";
  const TZ = "Asia/Tokyo";

  const LANG_NAMES = { ja: "日本語", en: "English", zh: "中文", ko: "한국어", th: "ไทย" };
  const HTML_LANG = { ja: "ja", en: "en", zh: "zh-Hans", ko: "ko", th: "th" };
  const IDLE_TIMEOUT_MS = 180000; // 3 minutes of inactivity before warning
  const IDLE_COUNTDOWN_SEC = 30;  // 30-second countdown before auto-reset

  // What to do with an existing in-memory signature if a contract-affecting
  // option is changed after the guest has signed. Easy to retune later.
  //   "keep"    — keep the signature (placeholder default; policy not decided)
  //   "clear"   — drop it and require a new signature
  //   "confirm" — reserved: keep for now, later prompt to confirm or re-sign
  const SIGNATURE_ON_CONTRACT_CHANGE = "keep";

  // User answers 11-29: fuel is optional; reset clears fuel+plate; plate shows to guest.
  // If unset, the guest guide says “ask a staff member”, and the contract fuel box
  // stays blank (overlay still off until 总BOT sends official coords/translations).
  const FUEL_REQUIRED = false;
  // Reset / idle timeout clear fuel and plate (same as vehicle class).
  const CLEAR_VEHICLE_ON_RESET = true;
  // Guest rules page shows the plate above the fuel card when it is filled.
  const SHOW_PLATE_TO_GUEST = true;

  // Web-only fuel names (not contract wording). Chinese premium is currently
  // 「高级汽油」; change only this map if the user later prefers 「高辛烷值汽油」.
  const FUEL_WEB_LABELS = {
    zh: { regular: "普通汽油", premium: "高级汽油", diesel: "柴油" },
    en: { regular: "Regular", premium: "Premium", diesel: "Diesel" },
    ja: { regular: "レギュラー", premium: "ハイオク", diesel: "軽油" },
    ko: { regular: "보통 휘발유", premium: "고급 휘발유", diesel: "경유" },
    th: { regular: "เบนซิน", premium: "พรีเมียม", diesel: "ดีเซล" }
  };
  const FUEL_JA_NAMES = { regular: "レギュラー", premium: "ハイオク", diesel: "軽油" };
  const FUEL_COLOR_WORDS = {
    zh: { regular: "红色", premium: "黄色", diesel: "绿色" },
    en: { regular: "Red", premium: "Yellow", diesel: "Green" },
    ja: { regular: "赤", premium: "黄", diesel: "緑" },
    ko: { regular: "빨간색", premium: "노란색", diesel: "초록색" },
    th: { regular: "สีแดง", premium: "สีเหลือง", diesel: "สีเขียว" }
  };
  const FUEL_IDS = ["regular", "premium", "diesel"];

  const UI = {
    en: {
      brandTitle: "Car Rental Self Check-in",
      brandSub: "Please choose your language",
      staff: "Staff settings",
      staffNote: "Vehicle class, fuel type and plate number are for this guest only. They are cleared on reset (manual or idle auto-reset). Fuel type is optional; if it is not set, the guest screen asks them to check with staff. A plate number, if entered, is shown on the guest screen; it may be left blank and a contract can still be generated.",
      fuelType: "Fuel type",
      vehicleClass: "Vehicle class",
      regular: "Regular",
      premium: "Premium",
      diesel: "Diesel",
      compact: "Compact",
      other: "Other classes",
      notSet: "Not set",
      save: "Save",
      close: "Close",
      back: "Back",
      continue: "Continue",
      rulesIntro: "Please read each of the 11 terms and tick the box beside it. Continue is enabled when all 11 are ticked.",
      confirmRules: "I have read and agree to all 11 terms.",
      tickedCount: "{n} / 11 ticked",
      scrollHint: "Please scroll to the end",
      compIntro: "Basic coverage is already included at no extra charge. You may optionally add CDW or CDW+NOC to reduce what you pay if there is an accident. Please also read the policy below.",
      includedBanner: "Basic coverage is included (free)",
      noAddon: "No add-on (basic only)",
      addCdw: "Add CDW",
      addCdwNoc: "Add CDW+NOC",
      choosePlan: "Choose an option",
      pickPlan: "Please tap a compensation plan",
      planFree: "Included / free",
      maxLiability: "Maximum accident liability",
      riskHigh: "Highest risk",
      riskMid: "Still at risk",
      riskZero: "0 (*except total loss and damage to specific parts)",
      bothPrices: "See both prices in the table",
      signTitle: "Signature",
      signIntro: "Your handwritten signature will be placed on both signature lines of the contract:",
      signItem1: "Page 1 — Rental Car Agreement (all 11 terms ticked)",
      signItem2Prefix: "Page 2 — Compensation Policy — ",
      date: "Date",
      plan: "Plan",
      signHint: "Please sign in the box with your finger or a stylus.",
      signPlaceholder: "Sign here",
      clearSign: "Clear signature",
      confirmSign: "Confirm signature",
      needSign: "Please sign before continuing.",
      summaryTitle: "Check-in complete",
      summaryIntro: "Your signed 4-page contract (Shop copy + Customer copy) is ready. Tapping Print once prints both copies.",
      pdfReady: "PDF is ready",
      returnDevice: "Please return the device to the staff",
      download: "Save PDF (Staff)",
      print: "Print contract (2 copies)",
      reset: "Reset for next guest",
      resetQ: "Clear this guest’s information and start over? Vehicle class will also be cleared.",
      cancel: "Cancel",
      preparing: "Preparing the contract…",
      fuelUnset: "Please ask a staff member for the fuel type.",
      classUnset: "Vehicle class is not set",
      language: "Language",
      fuel: "Fuel type",
      plateGuest: "License plate",
      class: "Vehicle class"
    },
    ja: {
      brandTitle: "レンタカー セルフチェックイン",
      brandSub: "言語を選んでください",
      staff: "スタッフ設定",
      staffNote: "車両クラス・油種・ナンバーはこのお客様用です。リセット（手動／一定時間操作なし）すると消えます。油種は任意です。未選択のときはお客様画面に「スタッフにお尋ねください」と出ます。ナンバーを入力するとお客様画面にも表示されます。空欄のままでも契約書を作成できます。",
      fuelType: "油種",
      vehicleClass: "車両クラス",
      regular: "レギュラー",
      premium: "ハイオク",
      diesel: "軽油",
      compact: "小型車",
      other: "その他車種",
      notSet: "未設定",
      save: "保存",
      close: "閉じる",
      back: "戻る",
      continue: "次へ",
      rulesIntro: "以下の11項目をそれぞれお読みのうえ、各項目の左の枠にチェックを入れてください。11項目すべてにチェックが入ると次へ進めます。",
      confirmRules: "全11項目を読み、同意しました。",
      tickedCount: "{n} / 11 チェック済み",
      scrollHint: "最後までスクロールしてください",
      compIntro: "基本補償は料金に含まれています（無料）。事故時の負担を減らしたい場合は、任意で CDW または CDW+NOC を追加できます。以下の補償制度もご確認ください。",
      includedBanner: "基本補償（無料）が含まれています",
      noAddon: "追加しない（基本補償のみ）",
      addCdw: "CDWを追加する",
      addCdwNoc: "CDW+NOCを追加する",
      choosePlan: "オプションを選択",
      pickPlan: "補償プランを選んでください",
      planFree: "含まれています・無料",
      maxLiability: "事故時の最大負担総額",
      riskHigh: "リスク極めて高い",
      riskMid: "リスクあり",
      riskZero: "0（※全損及び特定部位の損傷を除く）",
      bothPrices: "料金は下の表をご覧ください",
      signTitle: "署名",
      signIntro: "この署名は契約書の両方の署名欄に記載されます。",
      signItem1: "1ページ目 — レンタカー貸渡契約書（全11項目にチェック済み）",
      signItem2Prefix: "2ページ目 — 補償制度 — ",
      date: "日付",
      plan: "プラン",
      signHint: "枠の中に、指またはペンで署名してください。",
      signPlaceholder: "ここに署名",
      clearSign: "書き直す",
      confirmSign: "署名を確定",
      needSign: "署名してから進んでください。",
      summaryTitle: "チェックイン完了",
      summaryIntro: "署名済みの契約書（店舗控え＋お客様控えの計4ページ）をご用意しました。1回の印刷で2部とも出力されます。",
      pdfReady: "PDFの準備ができました",
      returnDevice: "端末をスタッフにお返しください",
      download: "PDFを保存（スタッフ用）",
      print: "契約書を印刷（2部）",
      reset: "次のお客様用にリセット",
      resetQ: "このお客様の内容を消去して最初に戻りますか？車両クラス・油種・ナンバーもクリアされます。",
      cancel: "キャンセル",
      preparing: "契約書を作成しています…",
      fuelUnset: "油種はスタッフにお尋ねください",
      classUnset: "車両クラスは未設定",
      language: "言語",
      fuel: "油種",
      plateGuest: "ナンバー",
      class: "車両クラス"
    },
    zh: {
      brandTitle: "租车自助办理",
      brandSub: "请选择语言",
      staff: "スタッフ設定",
      staffNote: "车辆级别、油种、车牌号按每位客人设置，重置后会清空。油种可以不选；没选时客人画面会提示请问店员。填了车牌号会显示在客人画面；不填也能生成合同。",
      fuelType: "油种",
      vehicleClass: "车辆级别",
      regular: "普通汽油",
      premium: "高级汽油",
      diesel: "柴油",
      compact: "小型车",
      other: "其他车型",
      notSet: "未设置",
      save: "保存",
      close: "关闭",
      back: "返回",
      continue: "下一步",
      rulesIntro: "请逐条阅读以下 11 项条款，并在每条左侧勾选。全部勾选后即可继续。",
      confirmRules: "我已阅读并同意全部 11 项条款。",
      tickedCount: "已勾选 {n} / 11",
      scrollHint: "请滑动至最底部",
      compIntro: "基础补偿已包含在内（免费）。如需降低事故时的负担，可自愿加购 CDW 或 CDW+NOC。请同时阅读下方的补偿制度说明。",
      includedBanner: "基础补偿（免费）已包含",
      noAddon: "不加购（仅基础补偿）",
      addCdw: "加购 CDW",
      addCdwNoc: "加购 CDW+NOC",
      choosePlan: "请选择",
      pickPlan: "请点选一种补偿方案",
      planFree: "已包含 / 免费",
      maxLiability: "事故最大负担总额",
      riskHigh: "风险极高",
      riskMid: "仍有风险",
      riskZero: "0（*全损及特定部位损伤除外）",
      bothPrices: "价格请见下方对照表",
      signTitle: "签名",
      signIntro: "此手写签名将填写在合同两处签名栏：",
      signItem1: "第 1 页 — 租车合同（已勾选全部 11 项）",
      signItem2Prefix: "第 2 页 — 补偿制度 — ",
      date: "日期",
      plan: "方案",
      signHint: "请在框内用手指或触控笔签名。",
      signPlaceholder: "请在此签名",
      clearSign: "重写签名",
      confirmSign: "确认签名",
      needSign: "请先签名再继续。",
      summaryTitle: "办理完成",
      summaryIntro: "已生成含店铺联与客户联的 4 页签字合同。点一次打印即可直接印出两份。",
      pdfReady: "PDF 已准备好",
      returnDevice: "请将设备还给店员",
      download: "保存 PDF（店员用）",
      print: "打印合同（两份）",
      reset: "为下一位客人重置",
      resetQ: "清除这位客人的信息并重新开始？车辆级别也会被清空。",
      cancel: "取消",
      preparing: "正在生成合同…",
      fuelUnset: "油种请问店员",
      classUnset: "车辆级别未设置",
      language: "语言",
      fuel: "油种",
      plateGuest: "车牌号",
      class: "车辆级别"
    },
    ko: {
      brandTitle: "렌터카 셀프 체크인",
      brandSub: "언어를 선택해 주십시오",
      staff: "スタッフ設定",
      staffNote: "차량 등급, 유종, 번호판은 이번 고객용입니다. 재설정(수동 또는 일정 시간 미조작)하면 지워집니다. 유종은 선택 사항입니다. 선택하지 않으면 고객 화면에 직원에게 문의하라는 안내가 나옵니다. 번호판을 입력하면 고객 화면에도 표시됩니다. 비워 두어도 계약서를 만들 수 있습니다.",
      fuelType: "유종",
      vehicleClass: "차량 등급",
      regular: "보통 휘발유",
      premium: "고급 휘발유",
      diesel: "경유",
      compact: "소형차",
      other: "기타 차종",
      notSet: "미설정",
      save: "저장",
      close: "닫기",
      back: "뒤로",
      continue: "다음",
      rulesIntro: "아래 11개 조항을 각각 읽고 왼쪽 칸에 체크해 주십시오. 11개 모두 체크하면 다음으로 진행할 수 있습니다.",
      confirmRules: "전체 11개 조항을 읽고 동의합니다.",
      tickedCount: "{n} / 11 체크 완료",
      scrollHint: "끝까지 스크롤해 주십시오",
      compIntro: "기본 보상은 이미 포함되어 있습니다(무료). 사고 시 부담을 줄이려면 CDW 또는 CDW+NOC를 추가로 가입할 수 있습니다. 아래 보상제도도 읽어 주십시오.",
      includedBanner: "기본 보상(무료)이 포함되어 있습니다",
      noAddon: "추가 가입 안 함 (기본 보상만)",
      addCdw: "CDW 추가 가입",
      addCdwNoc: "CDW+NOC 추가 가입",
      choosePlan: "옵션 선택",
      pickPlan: "보상 플랜을 선택해 주세요",
      planFree: "포함 / 무료",
      maxLiability: "사고 시 최대 부담 총액",
      riskHigh: "위험 매우 높음",
      riskMid: "위험 남아 있음",
      riskZero: "0 (*전손 및 특정 부위 손상 제외)",
      bothPrices: "요금은 아래 표를 확인해 주십시오",
      signTitle: "서명",
      signIntro: "이 손글씨 서명은 계약서의 두 서명란에 모두 기입됩니다.",
      signItem1: "1페이지 — 자동차 임대차 계약서 (11개 조항 모두 체크됨)",
      signItem2Prefix: "2페이지 — 보상제도 — ",
      date: "날짜",
      plan: "플랜",
      signHint: "상자 안에 손가락 또는 펜으로 서명해 주십시오.",
      signPlaceholder: "여기에 서명",
      clearSign: "다시 쓰기",
      confirmSign: "서명 확인",
      needSign: "서명한 뒤 진행해 주십시오.",
      summaryTitle: "체크인 완료",
      summaryIntro: "서명된 계약서(매장 보관용 + 고객용 총 4페이지)가 준비되었습니다. 한 번 인쇄로 2부가 모두 출력됩니다.",
      pdfReady: "PDF가 준비되었습니다",
      returnDevice: "기기를 직원에게 반납해 주세요",
      download: "PDF 저장 (직원용)",
      print: "계약서 인쇄 (2부)",
      reset: "다음 고객을 위해 초기화",
      resetQ: "이 고객의 정보를 지우고 처음부터 다시 시작할까요? 차량 등급도 초기화됩니다.",
      cancel: "취소",
      preparing: "계약서를 작성하는 중입니다…",
      fuelUnset: "유종은 직원에게 문의해 주십시오",
      classUnset: "차량 등급 미설정",
      language: "언어",
      fuel: "유종",
      plateGuest: "차량 번호",
      class: "차량 등급"
    },
    th: {
      brandTitle: "เช็คอินเช่ารถด้วยตนเอง",
      brandSub: "กรุณาเลือกภาษา",
      staff: "スタッフ設定",
      staffNote: "ประเภทรถ ชนิดน้ำมัน และทะเบียนรถตั้งค่าสำหรับลูกค้าคนนี้ เมื่อรีเซ็ตจะถูกล้าง ชนิดน้ำมันไม่บังคับ ถ้ายังไม่เลือก หน้าลูกค้าจะบอกให้ถามพนักงาน หากกรอกทะเบียนรถ จะแสดงบนหน้าลูกค้า เว้นว่างก็ออกสัญญาได้",
      fuelType: "ชนิดน้ำมัน",
      vehicleClass: "ประเภทรถ",
      regular: "เบนซิน",
      premium: "พรีเมียม",
      diesel: "ดีเซล",
      compact: "รถขนาดเล็ก",
      other: "รถประเภทอื่น",
      notSet: "ยังไม่กำหนด",
      save: "บันทึก",
      close: "ปิด",
      back: "กลับ",
      continue: "ถัดไป",
      rulesIntro: "กรุณาอ่านข้อกำหนดทั้ง 11 ข้อ และทำเครื่องหมายที่ช่องด้านซ้ายของแต่ละข้อ เมื่อทำเครื่องหมายครบ 11 ข้อ จึงไปต่อได้",
      confirmRules: "ข้าพเจ้าได้อ่านและยอมรับข้อกำหนดทั้ง 11 ข้อ",
      tickedCount: "ทำเครื่องหมายแล้ว {n} / 11",
      scrollHint: "กรุณาเลื่อนไปจนถึงท้ายหน้า",
      compIntro: "การชดเชยพื้นฐานรวมอยู่ในบริการแล้ว (ฟรี) หากต้องการลดภาระเมื่อเกิดอุบัติเหตุ สามารถเลือกซื้อเพิ่ม CDW หรือ CDW+NOC ได้ กรุณาอ่านนโยบายด้านล่างด้วย",
      includedBanner: "รวมการชดเชยพื้นฐานแล้ว (ฟรี)",
      noAddon: "ไม่ซื้อเพิ่ม (การชดเชยพื้นฐานเท่านั้น)",
      addCdw: "ซื้อเพิ่ม CDW",
      addCdwNoc: "ซื้อเพิ่ม CDW+NOC",
      choosePlan: "เลือกตัวเลือก",
      pickPlan: "กรุณาเลือกแผนการชดเชย",
      planFree: "รวมอยู่แล้ว / ฟรี",
      maxLiability: "ยอดรับผิดชอบสูงสุดกรณีเกิดอุบัติเหตุ",
      riskHigh: "ความเสี่ยงสูงมาก",
      riskMid: "ยังมีความเสี่ยง",
      riskZero: "0 (*ยกเว้นกรณีรถเสียหายทั้งคันและความเสียหายของชิ้นส่วนเฉพาะ)",
      bothPrices: "ดูราคาทั้งสองแบบในตารางด้านล่าง",
      signTitle: "ลายมือชื่อ",
      signIntro: "ลายมือชื่อนี้จะถูกนำไปใส่ในช่องลายมือชื่อทั้งสองแห่งของสัญญา:",
      signItem1: "หน้า 1 — สัญญาเช่ารถยนต์ (ทำเครื่องหมายครบทั้ง 11 ข้อแล้ว)",
      signItem2Prefix: "หน้า 2 — ระบบการชดเชย — ",
      date: "วันที่",
      plan: "แผน",
      signHint: "กรุณาลงลายมือชื่อในกรอบด้วยนิ้วหรือปากกา",
      signPlaceholder: "ลงลายมือชื่อที่นี่",
      clearSign: "เขียนใหม่",
      confirmSign: "ยืนยันลายมือชื่อ",
      needSign: "กรุณาลงลายมือชื่อก่อนดำเนินการต่อ",
      summaryTitle: "เช็คอินเสร็จสิ้น",
      summaryIntro: "สัญญาพร้อมลายมือชื่อ (ฉบับร้าน + ฉบับลูกค้า รวม 4 หน้า) พร้อมแล้ว กดพิมพ์ครั้งเดียวจะได้ทั้ง 2 ชุด",
      pdfReady: "PDF พร้อมแล้ว",
      returnDevice: "กรุณาคืนอุปกรณ์ให้พนักงาน",
      download: "บันทึก PDF (สำหรับพนักงาน)",
      print: "พิมพ์สัญญา (2 ชุด)",
      reset: "รีเซ็ตสำหรับลูกค้าคนถัดไป",
      resetQ: "ล้างข้อมูลของลูกค้าคนนี้แล้วเริ่มใหม่หรือไม่ ประเภทรถจะถูกล้างด้วย",
      cancel: "ยกเลิก",
      preparing: "กำลังจัดทำสัญญา…",
      fuelUnset: "ชนิดน้ำมันกรุณาถามพนักงาน",
      classUnset: "ยังไม่ได้กำหนดประเภทรถ",
      language: "ภาษา",
      fuel: "ชนิดน้ำมัน",
      plateGuest: "ทะเบียนรถ",
      class: "ประเภทรถ"
    }
  };

  const state = {
    lang: "en",
    langSelected: false,
    fuel: null,
    plateNumber: null,
    vehicleClass: null,
    plan: null,
    thirdPartyAck: false,
    rulesChecked: [false, false, false, false, false, false, false, false, false, false, false],
    compScrolled: false,
    signatureDataUrl: null,
    hasStroke: false,
    signedAt: null,
    pdfBlob: null,
    pdfUrl: null,
    printReady: false,
    screen: "language"
  };

  let sigDrawing = false;
  let sigLast = null;
  let sigResizeGen = 0;
  let sigNeedsExport = false;

  function t(key) {
    return (UI[state.lang] || UI.en)[key] || key;
  }
  function C() {
    return window.CONTRACT[state.lang] || window.CONTRACT.en;
  }

  function tokyoNow() {
    return new Date(new Date().toLocaleString("en-US", { timeZone: TZ }));
  }

  function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}/${m}/${day}`;
  }

  function formatDateLong(d) {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    if (state.lang === "ja" || state.lang === "zh") return `${y}年${m}月${day}日`;
    if (state.lang === "ko") return `${y}년 ${m}월 ${day}일`;
    if (state.lang === "th") {
      const months = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
      return `${day} ${months[d.getMonth()]} ${y}`;
    }
    const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    return `${day} ${months[d.getMonth()]} ${y}`;
  }

  function allRulesTicked() {
    return state.rulesChecked.length === 11 && state.rulesChecked.every(Boolean);
  }

  let toastTimer = null;
  function showFlowToast(msg) {
    const el = $("#flow-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3800);
  }
  function hideFlowToast() {
    const el = $("#flow-toast");
    if (el) el.classList.add("hidden");
    clearTimeout(toastTimer);
  }
  function pulseEl(el) {
    if (!el) return;
    el.classList.remove("attention");
    void el.offsetWidth;
    el.classList.add("attention");
    setTimeout(() => el.classList.remove("attention"), 2000);
  }
  function setBtnInactive(btn, inactive) {
    if (!btn) return;
    btn.classList.toggle("is-disabled", !!inactive);
    btn.setAttribute("aria-disabled", inactive ? "true" : "false");
  }

  function updateRulesProgress() {
    const n = state.rulesChecked.filter(Boolean).length;
    const el = $("#rules-progress");
    if (el) {
      el.textContent = t("tickedCount").replace("{n}", String(n));
      el.classList.toggle("done", n === 11);
    }
    setBtnInactive($("#btn-rules-next"), !allRulesTicked());
  }

  function clearPersistedStaff() {
    // Vehicle class is per guest and must not survive reset or a page reload.
    try { localStorage.removeItem(STAFF_KEY); } catch (e) { /* ignore */ }
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function resetPaneScroll(paneId) {
    const pane = document.getElementById(paneId);
    if (pane) pane.scrollTop = 0;
  }

  function showScreen(id) {
    state.screen = id;
    hideFlowToast();
    $all(".screen").forEach((el) => el.classList.toggle("hidden", el.id !== "screen-" + id));
    window.scrollTo(0, 0);
    if (id === "rules") {
      resetPaneScroll("rules-pane");
    }
    if (id === "compensation") {
      if (!state.compScrolled) resetPaneScroll("comp-pane");
      setupScrollWatch("comp-pane", "comp");
      updateTableSwipeHint();
    }
    if (id === "signature") {
      refreshSignInfo();
      requestAnimationFrame(() => {
        resizeCanvas();
        requestAnimationFrame(resizeCanvas);
      });
    }
    if (id === "summary") prepareSummary();
    resetIdleTimer();
  }

  function applyChrome() {
    document.documentElement.lang = (state.screen === "language" && !state.langSelected)
      ? "ja"
      : (HTML_LANG[state.lang] || "ja");
    $all("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    applyReturnDevice();
    applyStaffLabels();
    const closeBtn = $("#help-close-btn");
    if (closeBtn) closeBtn.textContent = hu("close") || t("close");
    const disc = $("#help-disclaimer");
    if (disc) disc.textContent = hu("disclaimer");
    updateStaffChips();
    renderRules();
    renderCompensation();
  }

  function isValidFuel(fuel) {
    return FUEL_IDS.indexOf(fuel) !== -1;
  }

  function normalizePlate(value) {
    return String(value || "").trim();
  }

  function fuelLabel(fuel, lang) {
    const table = FUEL_WEB_LABELS[lang || state.lang] || FUEL_WEB_LABELS.en;
    if (isValidFuel(fuel)) return table[fuel];
    const L = UI[lang || state.lang] || UI.en;
    return L.notSet;
  }

  function fuelLabelWithColor(fuel, lang) {
    if (!isValidFuel(fuel)) return fuelLabel(fuel, lang);
    const L = lang || state.lang;
    const name = fuelLabel(fuel, L);
    const color = (FUEL_COLOR_WORDS[L] || FUEL_COLOR_WORDS.en)[fuel];
    if (L === "ko") return `${name}(${color})`;
    if (L === "en" || L === "th") return `${name} (${color})`;
    return `${name}（${color}）`;
  }
  function fuelLocalWithColor(fuel, lang) {
    return fuelLabelWithColor(fuel, lang);
  }
  function classLabel(v, lang) {
    const L = UI[lang || state.lang];
    if (v === "compact") return L.compact;
    if (v === "other") return L.other;
    return L.notSet;
  }

  function updateStaffCurrentFuel() {
    const el = $("#staff-current-fuel");
    if (!el) return;
    const fuel = isValidFuel(state.fuel) ? state.fuel : null;
    if (fuel) {
      el.textContent = "現在の油種（反映済み）：" + fuelLabelWithColor(fuel, "ja");
      el.classList.remove("is-unset");
    } else {
      el.textContent = "現在の油種（反映済み）：未選択";
      el.classList.add("is-unset");
    }
  }

  function updateStaffChips() {
    const box = $("#staff-status");
    if (box) {
      // Always Japanese on the language screen so guests are not shown English staff hints.
      const ja = UI.ja;
      const chips = [];
      if (state.vehicleClass === "compact" || state.vehicleClass === "other") {
        const label = state.vehicleClass === "compact" ? ja.compact : ja.other;
        chips.push(`<span class="chip ok" lang="ja" data-testid="staff-class-set">${ja.class}：${label}</span>`);
      }
      const fuel = isValidFuel(state.fuel) ? state.fuel : null;
      if (fuel) {
        chips.push(`<span class="chip ok fuel-chip ${fuel}" lang="ja" data-testid="staff-fuel-set">油種：${escapeHtml(fuelLabelWithColor(fuel, "ja"))}</span>`);
      }
      const plate = normalizePlate(state.plateNumber);
      if (plate) {
        chips.push(`<span class="chip ok" lang="ja" data-testid="staff-plate-set">ナンバー：${escapeHtml(plate)}</span>`);
      }
      box.innerHTML = chips.join("");
    }
    const btn = $("#btn-staff");
    if (btn) {
      btn.classList.toggle("needs-class", !state.vehicleClass);
    }
    updateStaffCurrentFuel();
  }

  /* ---------- Rules ---------- */
  function setBalancedTitle(el, text) {
    if (!el) return;
    el.replaceChildren();
    const str = String(text || "");
    const words = str.trim().split(/\s+/);
    if (words.length >= 3) {
      el.append(document.createTextNode(words.slice(0, -2).join(" ") + " "));
      const span = document.createElement("span");
      span.className = "no-break";
      span.textContent = words.slice(-2).join(" ");
      el.append(span);
    } else {
      el.textContent = str;
    }
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }


  function hu(key) {
    const H = window.HELP && window.HELP.ui && window.HELP.ui[key];
    if (!H) return "";
    return H[state.lang] || H.en || "";
  }

  function helpChipLabel(id) {
    const map = window.HELP && window.HELP.ui && window.HELP.ui.chipLabels;
    const entry = map && map[id];
    if (!entry) return "";
    return entry[state.lang] || entry.en || "";
  }

  function helpBtn(id, extraClass) {
    const disc = hu("disclaimer") || "Help";
    const chip = helpChipLabel(id);
    const aria = chip ? `${chip} (${disc})` : disc;
    const cls = extraClass ? "help-q " + extraClass : "help-q";
    const textHtml = chip ? `<span class="hq-label">${escapeHtml(chip)}</span>` : "";
    return `<span class="${cls}" role="button" tabindex="0" data-help="${id}" data-testid="help-${id}" aria-label="${escapeHtml(aria)}"><span aria-hidden="true">❓</span>${textHtml}</span>`;
  }

  function openHelp(id) {
    const term = window.HELP && window.HELP.terms && window.HELP.terms[id];
    if (!term) return;
    const lang = state.lang;
    const title = (term.title && (term.title[lang] || term.title.en)) || "";
    const paras = (term.body && (term.body[lang] || term.body.en)) || [];
    const disc = $("#help-disclaimer");
    if (disc) disc.textContent = hu("disclaimer");
    const ht = $("#help-title");
    if (ht) ht.textContent = title;
    const body = $("#help-body");
    if (body) {
      let html = "";
      if (term.image) {
        html += `<img class="help-fuel-img" src="${term.image}" alt="">`;
      }
      html += paras.map((para) => `<p>${escapeHtml(para)}</p>`).join("");
      body.innerHTML = html;
    }
    const closeBtn = $("#help-close-btn");
    if (closeBtn) closeBtn.textContent = hu("close") || t("close");
    const modal = $("#help-modal");
    if (modal) modal.classList.remove("hidden");
  }

  function closeHelp() {
    const modal = $("#help-modal");
    if (modal) modal.classList.add("hidden");
  }

  const RULE_HELP = {
    0: ["full_tank", "fuel_type"],
    3: ["penalty_vs_fine"],
    6: ["police_report"],
    8: ["hidden_damage"],
    9: ["gross_negligence"]
  };
  const RULE_NOTE_KEYS = { 3: "ruleNote4" };
  const ROW_HELP = ["property_vehicle", "property_vehicle", "noc", "roadside", "deductible"];

  function guestPlateHtml() {
    if (!SHOW_PLATE_TO_GUEST) return "";
    const plate = normalizePlate(state.plateNumber);
    if (!plate) return "";
    return `<p class="fuel-plate-guest" data-testid="guest-plate">
        <span class="fuel-plate-label">${escapeHtml(t("plateGuest"))}</span>
        <span class="fuel-plate-value">${escapeHtml(plate)}</span>
      </p>`;
  }

  function renderFuelGuide() {
    const host = $("#fuel-guide");
    if (!host) return;
    const fuel = isValidFuel(state.fuel) ? state.fuel : null;
    const plateHtml = guestPlateHtml();
    let fuelBody;
    if (fuel) {
      const local = fuelLabelWithColor(fuel, state.lang);
      const ja = fuelLabelWithColor(fuel, "ja");
      const sub = state.lang === "ja"
        ? ""
        : `<span class="fuel-ja-sub fuel-ja" lang="ja">${escapeHtml(ja)}</span>`;
      fuelBody = `
      <div class="fuel-selected ${fuel}" data-testid="fuel-selected" data-fuel="${fuel}">
        <span class="fuel-gun" aria-hidden="true"></span>
        <span class="fuel-selected-text">
          <span class="fuel-main fuel-local">${escapeHtml(local)}</span>
          ${sub}
        </span>
      </div>`;
    } else {
      fuelBody = `<p class="fuel-guide-unset" data-testid="fuel-unset">${escapeHtml(t("fuelUnset"))}</p>`;
    }
    host.innerHTML = `
      <span class="explain-tag">${escapeHtml(hu("explainTag"))}</span>
      <h3>${escapeHtml(hu("fuelGuideTitle"))}${helpBtn("fuel_type")}${helpBtn("full_tank")}</h3>
      <p>${escapeHtml(hu("fuelGuideIntro"))}</p>
      ${plateHtml}
      ${fuelBody}`;
  }

  function renderFaq() {
    const host = $("#comp-faq");
    const items = window.HELP && window.HELP.faq;
    if (!host || !items) return;
    const lang = state.lang;
    const lis = items.map((it, i) => {
      const q = (it.q && (it.q[lang] || it.q.en)) || "";
      const a = (it.a && (it.a[lang] || it.a.en)) || "";
      return `<details data-testid="faq-${i}"><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`;
    }).join("");
    host.innerHTML = `
      <span class="explain-tag">${escapeHtml(hu("explainTag"))}</span>
      <h3>${escapeHtml(hu("faqTitle"))}</h3>
      <div class="faq-list">${lis}</div>`;
  }

  function renderRules() {
    const host = $("#rules-list");
    if (!host) return;
    const c = C();
    setBalancedTitle($("#rules-title"), c.agreementTitle);
    const badges = $("#rules-badges");
    if (badges) {
      const bits = [];
      if (state.vehicleClass) bits.push(`<span class="chip ok">${t("class")}: ${classLabel(state.vehicleClass)}</span>`);
      badges.innerHTML = bits.join("");
    }
    renderFuelGuide();
    host.innerHTML = c.rules.map((rule, idx) => {
      const blocks = rule.blocks.map((b) => {
        const lead = b.lead ? `<span class="lead">${escapeHtml(b.lead)} </span>` : "";
        const cls = b.highlight ? " class=\"hl\"" : "";
        return `<p${cls}>${lead}${escapeHtml(b.text)}</p>`;
      }).join("");
      const checked = state.rulesChecked[idx] ? " checked" : "";
      const helps = (RULE_HELP[idx] || []).map((id) => helpBtn(id)).join("");
      const noteKey = RULE_NOTE_KEYS[idx];
      const note = noteKey ? hu(noteKey) : "";
      const noteHtml = note
        ? `<p class="rule-note" data-testid="rule-note-${idx}"><span class="explain-tag">${escapeHtml(hu("explainTag"))}</span> ${escapeHtml(note)}</p>`
        : "";
      return `<button type="button" class="rule${rule.highlight ? " highlight" : ""}${checked}" data-rule-idx="${idx}" data-testid="rule-${idx}">
        <span class="tickbox" aria-hidden="true">✓</span>
        <div>
          <h3>${escapeHtml(rule.num)}. ${escapeHtml(rule.title)}${helps}</h3>
          ${blocks}
          ${noteHtml}
        </div>
      </button>`;
    }).join("");
    updateRulesProgress();
  }

  /* ---------- Compensation ---------- */
  function planPriceLine(plan) {
    const c = C();
    if (plan === "basic") return t("planFree");
    const prices = c.planPrices[plan];
    const notes = c.planHeaderNotes || {};
    if (state.vehicleClass === "compact") return (prices && prices.compact) || "";
    if (state.vehicleClass === "other") return (prices && prices.other) || "";
    // No class set: list both prices, reusing the localized table-header notes.
    if (plan === "cdw") return [notes.cdwCompact, notes.cdwOther].filter(Boolean).join("\n");
    if (plan === "cdw_noc") return [notes.nocCompact, notes.nocOther].filter(Boolean).join("\n");
    if (prices && prices.compact && prices.other) return prices.compact + "\n" + prices.other;
    return "";
  }

  function planNameAndPrice(plan) {
    const c = C();
    const name = c.planFullNames[plan] || "";
    const price = planPriceLine(plan);
    if (!price) return name;
    if (price.indexOf("\n") >= 0) return name + "\n" + price;
    return name + "  (" + price + ")";
  }

  function escapeWithBreaks(s) {
    return escapeHtml(s).replace(/\n/g, "<br>");
  }

  // Split "小型车：3,300日元/24h" / "Compact: ¥3,300/24h" so the amount+currency
  // and the /24h unit never break mid-word. Fallback: escaped raw text.
  function splitPriceParts(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    const m = s.match(/^(?:(.+?)([:：]\s*))?([¥])?(\d{1,3}(?:,\d{3})*)(日元|円|엔)?(\s*\/\s*24(?:h| ชม\.))?$/);
    if (!m) return null;
    const label = ((m[1] || "") + (m[2] || ""));
    const amount = ((m[3] || "") + (m[4] || "") + (m[5] || ""));
    const unit = m[6] || "";
    if (!amount) return null;
    return { label, amount, unit };
  }

  function pricePartsHtml(raw) {
    const parts = splitPriceParts(raw);
    if (!parts) return escapeHtml(raw);
    const label = parts.label ? `<span class="price-label">${escapeHtml(parts.label)}</span>` : "";
    const amount = `<span class="price-amount">${escapeHtml(parts.amount)}</span>`;
    const unit = parts.unit ? `<span class="price-unit">${escapeHtml(parts.unit)}</span>` : "";
    return `<span class="price-item"><span class="price-main">${label}${amount}</span>${unit}</span>`;
  }

  function formatPlanPriceHtml(plan) {
    return String(planPriceLine(plan) || "").split("\n").filter(Boolean).map(pricePartsHtml).join("");
  }

  function renderThirdPartyNotice() {
    const host = $("#third-party-box");
    if (!host) return;
    const checked = state.thirdPartyAck ? " checked" : "";
    host.innerHTML = `
      <h3>${escapeHtml(hu("thirdPartyTitle"))}${helpBtn("third_party")}</h3>
      <p class="tp-body">${escapeHtml(hu("thirdPartyNotice"))}</p>
      <button type="button" class="third-party-ack${checked}" id="third-party-ack" data-testid="third-party-ack">
        <span class="tickbox" aria-hidden="true">✓</span>
        <span>${escapeHtml(hu("thirdPartyAck"))}</span>
      </button>`;
  }

  function renderCompensation() {
    const c = C();
    setBalancedTitle($("#comp-title"), c.compensationTitle);
    const banner = $("#included-banner");
    if (banner) {
      banner.innerHTML = `<span class="mark">✓</span><span>${escapeHtml(t("includedBanner"))}</span>`;
    }
    renderThirdPartyNotice();

    const planIds = ["basic", "cdw", "cdw_noc"];
    const hdClass = { basic: "hd-basic", cdw: "hd-cdw", cdw_noc: "hd-noc" };
    const headerCells = planIds.map((p, i) => {
      const selected = state.plan === p;
      const varies = !state.vehicleClass && p !== "basic" ? " varies" : "";
      const help = p === "basic" ? "" : helpBtn(p, "plan-help");
      const checked = selected ? "true" : "false";
      const tab = (selected || (!state.plan && p === "basic")) ? "0" : "-1";
      return `<th class="plan-choice ${hdClass[p]}${selected ? " selected" : ""}" data-plan="${p}">
        <button type="button" class="plan-select" role="radio" aria-checked="${checked}" tabindex="${tab}" data-plan="${p}" data-testid="plan-${p}">
          <span class="plan-mark" aria-hidden="true"></span>
          <span class="plan-title">${escapeHtml(c.tableHeaders[i + 1])}</span>
          <span class="plan-price${varies}">${formatPlanPriceHtml(p)}</span>
        </button>
        ${help}
      </th>`;
    }).join("");

    const hintOn = state.plan ? " has-plan" : "";
    const html = `<p class="plan-pick-hint${hintOn}" id="plan-pick-hint" data-testid="plan-pick-hint">${escapeHtml(t("pickPlan"))}</p>
    <table class="comp">
      <caption>${escapeHtml(c.tableCaption)}</caption>
      <colgroup>
        <col class="col-item">
        <col class="col-plan col-basic">
        <col class="col-plan col-cdw">
        <col class="col-plan col-noc">
      </colgroup>
      <thead>
        <tr role="radiogroup" aria-label="${escapeHtml(t("choosePlan"))}">
          <th scope="col">${escapeHtml(c.tableHeaders[0])}</th>
          ${headerCells}
        </tr>
      </thead>
      <tbody>
        ${c.tableRows.map((row, ri) => {
          const cls = row.emphasize ? " class=\"max\"" : "";
          const bCls = row.emphasize ? " risk-high" : "";
          const dCls = row.emphasize ? " risk-mid" : "";
          const nCls = row.emphasize ? " risk-zero" : "";
          const rowHelp = ROW_HELP[ri] ? helpBtn(ROW_HELP[ri]) : "";
          const sel = (p) => state.plan === p ? " selected" : "";
          return `<tr${cls}>
            <td class="item">${escapeHtml(row.item)}${rowHelp}</td>
            <td class="plan-choice${bCls}${sel("basic")}" data-plan="basic">${escapeHtml(row.basic)}</td>
            <td class="plan-choice${dCls}${sel("cdw")}" data-plan="cdw">${escapeHtml(row.cdw)}</td>
            <td class="plan-choice${nCls}${sel("cdw_noc")}" data-plan="cdw_noc">${escapeHtml(row.noc)}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
    $("#comp-table").innerHTML = html;
    $("#comp-notes").innerHTML = c.footnotes.map((f) => `<p>${escapeHtml(f)}</p>`).join("");

    const noticeItems = c.importantItems.map((it) => {
      let text = escapeHtml(it.text);
      if (it.emphasis) {
        const em = escapeHtml(it.emphasis);
        text = text.replace(em, `<strong>${em}</strong>`);
      }
      return `<li>${text}</li>`;
    }).join("");
    $("#comp-notice").innerHTML = `<h3>${escapeHtml(c.importantTitle)}${helpBtn("police_report")}</h3><ul>${noticeItems}</ul>`;

    const excl = c.exclusions.map((e) => {
      const isSpecific = /特定部位|Damage to specific parts|특정 부위|ชิ้นส่วนเฉพาะ/.test(e.lead || "");
      const h = isSpecific ? helpBtn("specific_parts") : "";
      return `<p><span class="lead">${escapeHtml(e.lead)} </span>${h}${escapeHtml(e.text)}</p>`;
    }).join("");
    let total = escapeHtml(c.totalLoss);
    if (c.totalLossEmphasis) {
      const em = escapeHtml(c.totalLossEmphasis);
      total = total.replace(em, `<strong>${em}</strong>`);
    }
    $("#comp-extra").innerHTML = `
      <div class="box">
        <h3>${escapeHtml(c.exclusionsTitle)}</h3>
        <p class="lead-note">${escapeHtml(c.exclusionsLead)}</p>
        ${excl}
      </div>
      <div>
        <div class="box" style="margin-bottom:12px">
          <h3>${escapeHtml(c.totalLossTitle)}${helpBtn("total_loss")}</h3>
          <p>${total}</p>
        </div>
        <div class="box alert">
          <h3>${escapeHtml(c.specialTitle)}</h3>
          <p>${escapeHtml(c.special)}</p>
        </div>
      </div>`;
    $("#comp-ack").textContent = c.confirmComp;
    renderFaq();
    updateCompContinue();
    updateTableSwipeHint();
  }

  function updateTableSwipeHint() {
    const hint = $("#table-swipe-hint");
    const wrap = $("#comp-table");
    if (!hint || !wrap) return;
    hint.textContent = hu("tableSwipeHint");
    requestAnimationFrame(() => {
      const needsScroll = wrap.scrollWidth > wrap.clientWidth + 4;
      hint.classList.toggle("hidden", !needsScroll);
    });
  }

  function updateCompContinue() {
    setBtnInactive($("#btn-comp-next"), !(state.plan && state.compScrolled && state.thirdPartyAck));
  }

  function applyPlanColumnState() {
    const wrap = $("#comp-table");
    if (!wrap) return;
    const hint = $("#plan-pick-hint");
    if (hint) hint.classList.toggle("has-plan", !!state.plan);
    wrap.querySelectorAll("[data-plan]").forEach((el) => {
      el.classList.toggle("selected", !!state.plan && el.dataset.plan === state.plan);
    });
    const radios = Array.from(wrap.querySelectorAll(".plan-select"));
    const current = radios.find((r) => r.dataset.plan === state.plan) || radios[0];
    radios.forEach((r) => {
      const on = !!state.plan && r.dataset.plan === state.plan;
      r.setAttribute("aria-checked", on ? "true" : "false");
      r.tabIndex = r === current ? 0 : -1;
    });
  }

  function selectPlan(plan, opts) {
    if (!plan || (plan !== "basic" && plan !== "cdw" && plan !== "cdw_noc")) return;
    const prev = state.plan;
    state.plan = plan;
    onContractOptionChanged("plan", prev, plan);
    applyPlanColumnState();
    updateCompContinue();
    if (opts && opts.focus) {
      const btn = document.querySelector('.plan-select[data-plan="' + plan + '"]');
      if (btn) btn.focus();
    }
  }

  /* ---------- Scroll lock ---------- */
  function isAtBottom(el) {
    return el.scrollHeight - el.clientHeight - el.scrollTop <= 12;
  }

  function setupScrollWatch(paneId, kind) {
    const pane = document.getElementById(paneId);
    const update = () => {
      const ok = isAtBottom(pane);
      if (kind === "comp") {
        if (ok) state.compScrolled = true;
        const hint = $("#comp-scroll-hint");
        if (hint) hint.classList.toggle("hidden", state.compScrolled);
        updateCompContinue();
      }
    };
    pane.onscroll = update;
    // If content already fits, treat as scrolled.
    requestAnimationFrame(() => {
      if (pane.scrollHeight <= pane.clientHeight + 4) {
        pane.scrollTop = pane.scrollHeight;
      }
      update();
    });
  }

  /* ---------- Signature canvas ---------- */
  function sigCanvas() { return $("#sig-canvas"); }

  function hasSavedSignature() {
    return !!(state.hasStroke || state.signatureDataUrl);
  }

  function applySignatureChrome() {
    const has = hasSavedSignature();
    state.hasStroke = has;
    const ph = $(".pad-placeholder");
    if (ph) ph.classList.toggle("hide", has);
    const fr = $(".pad-frame");
    if (fr) fr.classList.toggle("dirty", has);
    setBtnInactive($("#btn-sign-next"), !has);
  }

  function snapshotSignature() {
    if (!state.hasStroke) return state.signatureDataUrl;
    // Re-export only after new strokes; otherwise keep the original bytes so
    // a later canvas restore (contain-fit / rotate) cannot replace the signature.
    if (state.signatureDataUrl && !sigNeedsExport) {
      if (!state.signedAt) state.signedAt = tokyoNow();
      return state.signatureDataUrl;
    }
    const url = exportSignature();
    if (url) {
      state.signatureDataUrl = url;
      sigNeedsExport = false;
    }
    if (!state.signedAt) state.signedAt = tokyoNow();
    return state.signatureDataUrl;
  }

  function commitSignature() {
    if (state.signatureDataUrl && !sigNeedsExport) return state.signatureDataUrl;
    return snapshotSignature();
  }

  function styleSigContext(ctx, dpr) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 2.4 * dpr;
  }

  function paintSignatureDataUrl(ctx, canvas, dataUrl, gen) {
    const img = new Image();
    img.onload = () => {
      if (gen !== sigResizeGen) return;
      const iw = img.naturalWidth, ih = img.naturalHeight;
      if (!iw || !ih) return;
      const scale = Math.min(canvas.width / iw, canvas.height / ih);
      const dw = iw * scale, dh = ih * scale;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, dx, dy, dw, dh);
    };
    img.src = dataUrl;
  }

  // If a contract-affecting option changes after a signature exists, honour
  // SIGNATURE_ON_CONTRACT_CHANGE. "confirm" is reserved and currently keeps.
  function onContractOptionChanged(field, prev, next) {
    if (prev === next) return;
    if (!hasSavedSignature()) return;
    if (SIGNATURE_ON_CONTRACT_CHANGE === "clear") {
      clearSignature();
    }
  }

  function resizeCanvas() {
    const canvas = sigCanvas();
    if (!canvas) return;
    const frame = canvas.parentElement;
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    if (w < 10 || h < 10) return;
    const nextW = Math.round(w * dpr);
    const nextH = Math.round(h * dpr);
    const sizeChanged = canvas.width !== nextW || canvas.height !== nextH;

    // Keep a stable in-memory copy before the bitmap is cleared by a resize.
    if (state.hasStroke && sigNeedsExport && canvas.width > 0 && canvas.height > 0) {
      snapshotSignature();
    } else if (state.hasStroke && !state.signatureDataUrl && canvas.width > 0 && canvas.height > 0) {
      snapshotSignature();
    }

    applySignatureChrome();
    if (!sizeChanged && canvas.width > 0) {
      styleSigContext(canvas.getContext("2d"), dpr);
      return;
    }

    const gen = ++sigResizeGen;
    canvas.width = nextW;
    canvas.height = nextH;
    const ctx = canvas.getContext("2d");
    styleSigContext(ctx, dpr);
    if (state.signatureDataUrl) paintSignatureDataUrl(ctx, canvas, state.signatureDataUrl, gen);
  }

  function posOnCanvas(ev) {
    const canvas = sigCanvas();
    const r = canvas.getBoundingClientRect();
    const src = ev.touches ? ev.touches[0] : ev;
    const x = (src.clientX - r.left) * (canvas.width / r.width);
    const y = (src.clientY - r.top) * (canvas.height / r.height);
    return { x, y };
  }

  function startDraw(ev) {
    ev.preventDefault();
    if (ev.pointerId != null && ev.target && ev.target.setPointerCapture) {
      try { ev.target.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    }
    sigDrawing = true;
    sigLast = posOnCanvas(ev);
    const ctx = sigCanvas().getContext("2d");
    ctx.beginPath();
    ctx.arc(sigLast.x, sigLast.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    state.hasStroke = true;
    sigNeedsExport = true;
    if (!state.signedAt) state.signedAt = tokyoNow();
    applySignatureChrome();
  }
  function moveDraw(ev) {
    if (!sigDrawing) return;
    ev.preventDefault();
    const p = posOnCanvas(ev);
    const ctx = sigCanvas().getContext("2d");
    ctx.beginPath();
    ctx.moveTo(sigLast.x, sigLast.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    sigLast = p;
  }
  function endDraw(ev) {
    if (!sigDrawing) return;
    ev.preventDefault();
    sigDrawing = false;
    sigLast = null;
    if (state.hasStroke) snapshotSignature();
  }

  function clearSignature() {
    const canvas = sigCanvas();
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    state.hasStroke = false;
    state.signatureDataUrl = null;
    state.signedAt = null;
    sigNeedsExport = false;
    applySignatureChrome();
  }

  function exportSignature() {
    const canvas = sigCanvas();
    // Trim mostly-empty margins and export PNG with transparency.
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    const img = ctx.getImageData(0, 0, width, height);
    const data = img.data;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = data[(y * width + x) * 4 + 3];
        if (a > 10) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) return null;
    const pad = 8;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d").drawImage(canvas, minX, minY, w, h, 0, 0, w, h);
    return out.toDataURL("image/png");
  }

  function refreshSignInfo() {
    const c = C();
    $("#sign-item2").textContent = t("signItem2Prefix") + c.planFullNames[state.plan];
    $("#sign-date").textContent = formatDateLong(state.signedAt || tokyoNow());
    $("#sign-plan").textContent = planNameAndPrice(state.plan);
    applySignatureChrome();
  }

  /* ---------- PDF / summary ---------- */
  function filenameForPdf() {
    const d = state.signedAt || tokyoNow();
    const stamp = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}`;
    const plan = state.plan ? state.plan.replace("_", "+") : "unsigned";
    return `rental-contract-${stamp}-${state.lang.toUpperCase()}-${plan}.pdf`;
  }

  async function generatePdf() {
    if (state.pdfUrl) {
      URL.revokeObjectURL(state.pdfUrl);
      state.pdfUrl = null;
    }
    clearPrintRoot();
    const dataUrl = commitSignature();
    const fillOpts = {
      lang: state.lang,
      plan: state.plan,
      signatureDataUrl: dataUrl,
      dateText: formatDate(state.signedAt || tokyoNow()),
      rulesChecked: state.rulesChecked.slice(),
      thirdPartyAck: !!state.thirdPartyAck,
      fuel: isValidFuel(state.fuel) ? state.fuel : null,
      plateNumber: normalizePlate(state.plateNumber)
    };
    // Bare PDF (no fuel/plate overlay) for #print-root, so canvas fillText
    // is the only text in those boxes and cannot ghost over a pdf.js draw.
    const bare = await fillContractPdf(Object.assign({}, fillOpts, { skipFuelPlate: true }));
    const stamp = window.stampFuelAndPlateOnPdf;
    let blob = bare;
    try {
      if (typeof stamp === "function") {
        blob = await stamp(bare, {
          lang: fillOpts.lang,
          fuel: fillOpts.fuel,
          plateNumber: fillOpts.plateNumber
        });
      } else {
        blob = await fillContractPdf(Object.assign({}, fillOpts, { skipFuelPlate: false }));
      }
    } catch (err) {
      console.error(err);
      blob = await fillContractPdf(Object.assign({}, fillOpts, { skipFuelPlate: false }));
    }
    state.pdfBlob = blob;
    state.pdfUrl = URL.createObjectURL(blob);
    try {
      await preparePrintRoot(bare);
    } catch (err) {
      console.error(err);
      clearPrintRoot();
    }
    return blob;
  }

  const PRINT_DPI = 200;

  function clearPrintRoot() {
    state.printReady = false;
    const root = $("#print-root");
    if (root) root.innerHTML = "";
  }

  /* If staff change fuel or plate after a contract was generated, drop the
     stale PDF and print images so the next summary visit rebuilds them.
     Do not await generation inside the print/share click. */
  function invalidateGeneratedContract() {
    if (!state.pdfBlob && !state.pdfUrl && !state.printReady) return;
    if (state.pdfUrl) {
      URL.revokeObjectURL(state.pdfUrl);
      state.pdfUrl = null;
    }
    state.pdfBlob = null;
    clearPrintRoot();
    setPrintButtonState();
    const dl = $("#btn-download");
    if (dl) dl.disabled = true;
  }

  function waitForImages(imgs) {
    return Promise.all(imgs.map((img) => {
      if (img.complete && img.naturalWidth) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }));
  }

  const PRINT_FONT_STACK = '"Hiragino Sans","Hiragino Kaku Gothic ProN","PingFang SC","PingFang TC","Apple SD Gothic Neo","Thonburi","Overlay CJK","Overlay Thai",sans-serif';

  async function ensurePrintFonts() {
    if (document.fonts && document.fonts.load) {
      const loads = [
        document.fonts.load('10px "Overlay CJK"'),
        document.fonts.load('10px "Overlay Thai"'),
        document.fonts.load('10px "Hiragino Sans"'),
        document.fonts.load('10px "PingFang SC"'),
        document.fonts.load('10px "Apple SD Gothic Neo"'),
        document.fonts.load('10px "Thonburi"')
      ];
      await Promise.all(loads.map((p) => p.catch(() => null)));
      if (document.fonts.ready) await document.fonts.ready.catch(() => null);
    }
  }

  function contractFuelText(lang, fuel) {
    if (typeof window.contractFuelLabel === "function") {
      return window.contractFuelLabel(lang, fuel) || "";
    }
    const table = {
      zh: { regular: "普通汽油（红色）", premium: "高级汽油（黄色）", diesel: "柴油（绿色）" },
      en: { regular: "Regular Gasoline (Red)", premium: "High-octane Gasoline (Yellow)", diesel: "Diesel (Green)" },
      ja: { regular: "レギュラー（赤）", premium: "ハイオク（黄）", diesel: "軽油（緑）" },
      ko: { regular: "휘발유(빨강)", premium: "고급휘발유(노랑)", diesel: "경유(초록)" },
      th: { regular: "เบนซิน (แดง)", premium: "พรีเมียม (เหลือง)", diesel: "ดีเซล (เขียว)" }
    };
    const row = table[lang] || table.en;
    return (fuel && row[fuel]) || "";
  }

  function drawFuelPlateOnCanvas(ctx, pageWidthPt) {
    const layout = window.FUEL_PLATE_LAYOUT || {
      plate: { x: 435.5, baselineTop: 39.75, maxWidth: 134.5, size: 10 },
      fuel:  { x: 435.5, baselineTop: 76.50, maxWidth: 134.5, size: 10, minSize: 7 }
    };
    const scale = ctx.canvas.width / pageWidthPt;
    const plate = normalizePlate(state.plateNumber) || "";
    const fuelText = contractFuelText(state.lang, isValidFuel(state.fuel) ? state.fuel : null);
    ctx.save();
    ctx.fillStyle = "#3a3a3a";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    if (plate && layout.plate) {
      ctx.font = (layout.plate.size * scale) + "px " + PRINT_FONT_STACK;
      ctx.fillText(plate, layout.plate.x * scale, layout.plate.baselineTop * scale);
    }
    if (fuelText && layout.fuel) {
      let size = layout.fuel.size;
      const minSize = layout.fuel.minSize || 7;
      const maxW = layout.fuel.maxWidth * scale;
      ctx.font = (size * scale) + "px " + PRINT_FONT_STACK;
      const width = ctx.measureText(fuelText).width;
      if (width > maxW) {
        size = Math.max(minSize, size * (maxW / width));
        ctx.font = (size * scale) + "px " + PRINT_FONT_STACK;
      }
      ctx.fillText(fuelText, layout.fuel.x * scale, layout.fuel.baselineTop * scale);
    }
    ctx.restore();
  }

  async function renderPrintImages(blob) {
    const lib = window.pdfjsLib;
    if (!lib) throw new Error("pdf.js failed to load");
    await ensurePrintFonts();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const srcDoc = await lib.getDocument({ data: bytes }).promise;
    const targetW = Math.round((210 / 25.4) * PRINT_DPI);
    const images = [];
    for (let i = 1; i <= srcDoc.numPages; i++) {
      const page = await srcDoc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: targetW / base.width });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      // Pages 1 and 3 are the two copies of contract page 1. Paint fuel/plate
      // with system fonts so iOS WebKit does not depend on pdf.js font rendering.
      if (i === 1 || i === 3) {
        drawFuelPlateOnCanvas(ctx, base.width);
      }
      // Same print-safe shrink as the shared PDF (pdf-fill PRINT_SAFE_SCALE),
      // so nothing sits in the printer's unprintable edge (~5mm).
      const safe = window.PRINT_SAFE_SCALE || 1;
      let outCanvas = canvas;
      if (safe < 1) {
        outCanvas = document.createElement("canvas");
        outCanvas.width = canvas.width;
        outCanvas.height = canvas.height;
        const octx = outCanvas.getContext("2d", { alpha: false });
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        octx.imageSmoothingQuality = "high";
        const w = canvas.width * safe, h = canvas.height * safe;
        octx.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      }
      images.push(outCanvas.toDataURL("image/jpeg", 0.92));
      canvas.width = 0;
      canvas.height = 0;
      if (outCanvas !== canvas) { outCanvas.width = 0; outCanvas.height = 0; }
    }
    if (srcDoc.destroy) await srcDoc.destroy();
    return images;
  }

  async function preparePrintRoot(blob) {
    const images = await renderPrintImages(blob);
    const root = $("#print-root");
    if (!root) throw new Error("print root missing");
    root.innerHTML = images.map((src, i) => {
      const last = i === images.length - 1 ? " last" : "";
      return '<div class="print-page' + last + '"><img src="' + src + '" width="210" height="297" alt=""></div>';
    }).join("");
    await waitForImages(Array.from(root.querySelectorAll("img")));
    state.printReady = root.querySelectorAll(".print-page").length > 0;
  }

  const STAFF_UI = {
    panelTitle: "スタッフ用",
    savePdf: "PDFを保存",
    print: "印刷する",
    reset: "リセット",
    cancel: "キャンセル",
    resetQ: "このお客様の内容を消去して最初に戻りますか？車両クラスもクリアされます。",
    printGo: "印刷画面を開く",
    printGoStandalone: "共有して印刷する",
    printConfirmStandalone: "このあと、iPadの共有メニューが開きます。「プリント」を選び、印刷設定で「両面」（長辺とじ）をオンにしてください。この4ページのファイルを1回印刷すると、表裏の契約書が2枚（店舗控え1枚・お客様控え1枚）出力されます。",
    standaloneHint: "ホーム画面から開いているため、印刷は iPad の共有メニューから「プリント」を選びます。",
    printShareFailed: "共有メニューを開けませんでした。「PDFを保存」で開いて、共有 → プリントを選んでください。",
    preparing: "契約書を作成しています…",
    printNotReady: "契約書の印刷準備中です。完了後にもう一度押してください。"
  };

  function staffJa(key) {
    if (key === "printConfirm" || key === "printHint" || key === "printContinue") {
      const H = window.HELP && window.HELP.ui && window.HELP.ui[key];
      return (H && (H.ja || H.en)) || "";
    }
    return STAFF_UI[key] || "";
  }

  function applyReturnDevice() {
    const main = $("#return-device-main");
    if (main) main.textContent = t("returnDevice");
    const ja = $("#return-device-ja");
    if (ja) ja.classList.toggle("hidden", state.lang === "ja");
  }

  function shortBuildId(cacheName) {
    const m = String(cacheName || "").match(/self-checkin-v\d+-([0-9a-f]+)/i);
    return m ? m[1] : String(cacheName || "");
  }

  function setBuildLabels(text) {
    const label = text ? ("ver. " + text) : "";
    ["#staff-build", "#sum-build"].forEach((sel) => {
      const el = $(sel);
      if (el) el.textContent = label;
    });
    state.buildId = text || "";
  }

  function readVersionFromWorker(worker) {
    if (!worker) return Promise.resolve("");
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(""), 800);
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = (ev) => {
          clearTimeout(t);
          const name = ev.data && ev.data.cacheName;
          resolve(name || "");
        };
        worker.postMessage({ type: "version" }, [ch.port2]);
      } catch (err) {
        clearTimeout(t);
        resolve("");
      }
    });
  }

  async function refreshBuildLabels() {
    let name = "";
    try {
      if (navigator.serviceWorker) {
        if (navigator.serviceWorker.controller) {
          name = await readVersionFromWorker(navigator.serviceWorker.controller);
        }
        if (!name) {
          const reg = await navigator.serviceWorker.getRegistration("./");
          const worker = (reg && (reg.active || reg.waiting || reg.installing)) || null;
          if (worker) name = await readVersionFromWorker(worker);
        }
      }
    } catch (err) {}
    if (!name) {
      try {
        const res = await fetch("sw.js", { cache: "same-origin" });
        if (res.ok) {
          const txt = await res.text();
          const m = txt.match(/CACHE_NAME\s*=\s*"(self-checkin-v\d+-[0-9a-f]+)"/);
          if (m) name = m[1];
        }
      } catch (err) {}
    }
    setBuildLabels(shortBuildId(name));
  }

  function applyStaffLabels() {
    const title = document.querySelector(".staff-panel-title");
    if (title) title.textContent = STAFF_UI.panelTitle;
    const dl = $("#btn-download");
    if (dl) dl.textContent = STAFF_UI.savePdf;
    const pr = $("#btn-print");
    if (pr) pr.textContent = STAFF_UI.print;
    const rs = $("#btn-reset");
    if (rs) rs.textContent = STAFF_UI.reset;
    const resetText = $("#reset-confirm-text");
    if (resetText) resetText.textContent = STAFF_UI.resetQ;
    const resetNo = $("#btn-reset-no");
    if (resetNo) resetNo.textContent = STAFF_UI.cancel;
    const resetYes = $("#btn-reset-yes");
    if (resetYes) resetYes.textContent = STAFF_UI.reset;
    const printCancel = $("#btn-print-cancel");
    if (printCancel) printCancel.textContent = STAFF_UI.cancel;
    const printGo = $("#btn-print-go");
    if (printGo) printGo.textContent = STAFF_UI.printGo;
  }

  async function prepareSummary() {
    const c = C();
    $("#sum-lang").textContent = LANG_NAMES[state.lang] || state.lang;
    applyReturnDevice();
    applyStaffLabels();
    refreshBuildLabels();
    setPrintButtonState();
    $("#sum-plan").textContent = planNameAndPrice(state.plan);
    $("#sum-date").textContent = formatDateLong(state.signedAt || tokyoNow());
    const img = $("#sum-sig");
    const dataUrl = commitSignature();
    img.src = dataUrl || "";
    const status = $("#pdf-status");
    if (status) {
      status.textContent = STAFF_UI.preparing;
      status.classList.remove("hidden");
    }
    $("#btn-download").disabled = true;
    $("#btn-print").disabled = true;
    try {
      await generatePdf();
      if (status) {
        status.textContent = "";
        status.classList.add("hidden");
      }
      $("#btn-download").disabled = false;
      setPrintButtonState();
    } catch (err) {
      if (status) {
        status.textContent = String(err.message || err);
        status.classList.remove("hidden");
      }
      console.error(err);
    }
  }

  function downloadPdf() {
    if (!state.pdfUrl) return;
    const a = document.createElement("a");
    a.href = state.pdfUrl;
    a.download = filenameForPdf();
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function isStandaloneDisplay() {
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      if (window.matchMedia) {
        if (window.matchMedia("(display-mode: standalone)").matches) return true;
        if (window.matchMedia("(display-mode: fullscreen)").matches) return true;
        if (window.matchMedia("(display-mode: minimal-ui)").matches) return true;
      }
    } catch (err) {}
    return false;
  }

  function canPrintWithSystemDialog() {
    return state.printReady && !isStandaloneDisplay();
  }

  function canSharePdf() {
    return !!(state.pdfBlob || state.pdfUrl);
  }

  function setPrintButtonState() {
    const pr = $("#btn-print");
    if (!pr) return;
    const enabled = canPrintWithSystemDialog() || (isStandaloneDisplay() && canSharePdf());
    pr.disabled = !enabled;
    const hint = $("#print-standalone-hint");
    if (hint) {
      if (isStandaloneDisplay()) {
        hint.textContent = STAFF_UI.standaloneHint;
        hint.classList.remove("hidden");
      } else {
        hint.textContent = "";
        hint.classList.add("hidden");
      }
    }
  }

  function showStaffStatus(msg) {
    const status = $("#pdf-status");
    if (!status) return;
    if (!msg) {
      status.textContent = "";
      status.classList.add("hidden");
      return;
    }
    status.textContent = msg;
    status.classList.remove("hidden");
  }

  // Must be started in the same synchronous click as the button
  // (iOS ignores share() / print() after await / setTimeout / onload).
  function sharePdfForPrint() {
    const blob = state.pdfBlob;
    if (!blob) return false;
    const name = filenameForPdf();
    try {
      const file = new File([blob], name, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        const p = navigator.share({ files: [file], title: name });
        if (p && typeof p.catch === "function") {
          p.catch((err) => {
            if (err && err.name === "AbortError") return;
            console.error(err);
            if (!openPdfExternally()) showStaffStatus(STAFF_UI.printShareFailed);
          });
        }
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return openPdfExternally();
  }

  function openPdfExternally() {
    if (!state.pdfUrl) return false;
    const a = document.createElement("a");
    a.href = state.pdfUrl;
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }

  function openPrintConfirm() {
    const standalone = isStandaloneDisplay();
    const ready = standalone ? canSharePdf() : state.printReady;
    if (!ready) {
      showStaffStatus(STAFF_UI.printNotReady);
      return;
    }
    const text = $("#print-confirm-text");
    if (text) {
      text.textContent = standalone ? STAFF_UI.printConfirmStandalone : staffJa("printConfirm");
    }
    const go = $("#btn-print-go");
    if (go) {
      go.textContent = standalone ? STAFF_UI.printGoStandalone : STAFF_UI.printGo;
      go.disabled = false;
    }
    const modal = $("#print-modal");
    if (modal) modal.classList.remove("hidden");
  }
  function closePrintConfirm() {
    const modal = $("#print-modal");
    if (modal) modal.classList.add("hidden");
  }
  function printPdf() {
    // iOS Safari ignores print() / share() after await / Promise / onload.
    // Start the system UI synchronously in this click handler.
    const standalone = isStandaloneDisplay();
    if (standalone) {
      if (!canSharePdf()) {
        const text = $("#print-confirm-text");
        if (text) text.textContent = STAFF_UI.printNotReady;
        const go = $("#btn-print-go");
        if (go) go.textContent = STAFF_UI.printNotReady;
        return;
      }
      closePrintConfirm();
      if (!sharePdfForPrint()) showStaffStatus(STAFF_UI.printShareFailed);
      return;
    }
    if (!state.printReady) {
      const text = $("#print-confirm-text");
      if (text) text.textContent = STAFF_UI.printNotReady;
      const go = $("#btn-print-go");
      if (go) go.textContent = STAFF_UI.printNotReady;
      return;
    }
    closePrintConfirm();
    window.print();
  }

  let idleTimer = null;
  let idleInterval = null;
  let idleLeft = IDLE_COUNTDOWN_SEC;

  function stopIdleTimers() {
    clearTimeout(idleTimer);
    clearInterval(idleInterval);
    idleTimer = null;
    idleInterval = null;
  }

  function closeIdleModal() {
    const m = $("#idle-modal");
    if (m) m.classList.add("hidden");
    clearInterval(idleInterval);
    idleInterval = null;
  }

  function updateIdleCountdownText() {
    const body = $("#idle-body");
    if (body) body.textContent = hu("idleBody").replace("{s}", String(idleLeft));
  }

  function openIdleWarning(seconds) {
    if (state.screen === "language") return;
    stopIdleTimers();
    idleLeft = typeof seconds === "number" ? seconds : IDLE_COUNTDOWN_SEC;
    const title = $("#idle-title");
    if (title) title.textContent = hu("idleTitle");
    const btnStay = $("#btn-idle-continue");
    if (btnStay) btnStay.textContent = hu("idleContinue");
    const btnReset = $("#btn-idle-reset");
    if (btnReset) btnReset.textContent = hu("idleReset");
    updateIdleCountdownText();
    const m = $("#idle-modal");
    if (m) m.classList.remove("hidden");
    idleInterval = setInterval(() => {
      idleLeft -= 1;
      if (idleLeft <= 0) {
        resetGuest();
        return;
      }
      updateIdleCountdownText();
    }, 1000);
  }

  function resetIdleTimer() {
    const m = $("#idle-modal");
    if (m && !m.classList.contains("hidden")) return;
    clearTimeout(idleTimer);
    idleTimer = null;
    if (state.screen === "language") return;
    idleTimer = setTimeout(() => openIdleWarning(IDLE_COUNTDOWN_SEC), IDLE_TIMEOUT_MS);
  }

  function closeAllModals() {
    closeHelp();
    closePrintConfirm();
    closeResetConfirm();
    closeIdleModal();
  }

  function resetGuest() {
    stopIdleTimers();
    closeAllModals();
    hideFlowToast();
    if (state.pdfUrl) URL.revokeObjectURL(state.pdfUrl);
    clearPrintRoot();
    state.plan = null;
    if (CLEAR_VEHICLE_ON_RESET) {
      state.fuel = null;
      state.plateNumber = null;
    }
    state.thirdPartyAck = false;
    state.rulesChecked = [false, false, false, false, false, false, false, false, false, false, false];
    state.compScrolled = false;
    state.signatureDataUrl = null;
    state.hasStroke = false;
    state.signedAt = null;
    sigNeedsExport = false;
    state.pdfBlob = null;
    state.pdfUrl = null;
    state.langSelected = false;
    state.vehicleClass = null;
    clearPersistedStaff();
    clearSignatureQuiet();
    resetPaneScroll("rules-pane");
    resetPaneScroll("comp-pane");
    state.lang = "en";
    showScreen("language");
    applyChrome();
  }

  function clearSignatureQuiet() {
    const canvas = sigCanvas();
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const ph = $(".pad-placeholder");
    if (ph) ph.classList.remove("hide");
    const fr = $(".pad-frame");
    if (fr) fr.classList.remove("dirty");
  }

  /* ---------- Staff modal ---------- */
  function syncStaffForm() {
    $all(".choice[data-class]").forEach((b) => b.classList.toggle("selected", b.dataset.class === (state.vehicleClass || "")));
    $all(".choice[data-fuel]").forEach((b) => b.classList.toggle("selected", b.dataset.fuel === (state.fuel || "")));
    const plate = $("#staff-plate");
    if (plate) plate.value = state.plateNumber || "";
  }

  function readStaffPlate() {
    const plate = $("#staff-plate");
    if (plate) state.plateNumber = normalizePlate(plate.value) || null;
  }

  function openStaff() {
    syncStaffForm();
    updateStaffCurrentFuel();
    refreshBuildLabels();
    $("#btn-staff").classList.add("hidden");
    $("#staff-modal").classList.remove("hidden");
  }
  function closeStaff() {
    const prevPlate = state.plateNumber;
    readStaffPlate();
    if (prevPlate !== state.plateNumber) invalidateGeneratedContract();
    $("#btn-staff").classList.remove("hidden");
    $("#staff-modal").classList.add("hidden");
    updateStaffChips();
    if (state.screen === "compensation") renderCompensation();
    if (state.screen === "rules") renderRules();
    else renderFuelGuide();
    if (state.screen === "summary") prepareSummary();
  }

  /* ---------- Confirm reset ---------- */
  function openResetConfirm() {
    $("#reset-modal").classList.remove("hidden");
  }
  function closeResetConfirm() {
    $("#reset-modal").classList.add("hidden");
  }

  /* ---------- Events ---------- */
  function bind() {
    $("#lang-grid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lang]");
      if (!btn) return;
      const prevLang = state.lang;
      state.lang = btn.dataset.lang;
      state.langSelected = true;
      onContractOptionChanged("lang", prevLang, state.lang);
      applyChrome();
      showScreen("rules");
    });
    $("#btn-staff").addEventListener("click", openStaff);
    $("#btn-staff-close").addEventListener("click", () => {
      closeStaff();
    });
    $all(".choice[data-class]").forEach((b) => {
      b.addEventListener("click", () => {
        state.vehicleClass = b.dataset.class || null;
        $all(".choice[data-class]").forEach((x) => x.classList.toggle("selected", x === b));
      });
    });
    $all(".choice[data-fuel]").forEach((b) => {
      b.addEventListener("click", () => {
        const next = b.dataset.fuel || null;
        if (next !== state.fuel) invalidateGeneratedContract();
        state.fuel = next;
        $all(".choice[data-fuel]").forEach((x) => x.classList.toggle("selected", x === b));
        updateStaffChips();
      });
    });
    const plateInput = $("#staff-plate");
    if (plateInput) {
      const applyPlate = () => {
        const next = normalizePlate(plateInput.value) || null;
        if (next !== state.plateNumber) invalidateGeneratedContract();
        state.plateNumber = next;
        updateStaffChips();
      };
      plateInput.addEventListener("input", applyPlate);
      plateInput.addEventListener("change", applyPlate);
      plateInput.addEventListener("blur", applyPlate);
    }
    const staffModal = $("#staff-modal");
    if (staffModal) {
      staffModal.addEventListener("click", (e) => {
        if (e.target === staffModal) closeStaff();
      });
    }

    $("#rules-list").addEventListener("click", (e) => {
      if (e.target.closest(".help-q")) return;
      const card = e.target.closest("[data-rule-idx]");
      if (!card) return;
      const idx = Number(card.dataset.ruleIdx);
      const prev = state.rulesChecked[idx];
      state.rulesChecked[idx] = !state.rulesChecked[idx];
      card.classList.toggle("checked", state.rulesChecked[idx]);
      onContractOptionChanged("rule" + idx, prev, state.rulesChecked[idx]);
      updateRulesProgress();
    });
    $("#btn-rules-next").addEventListener("click", () => {
      if (!allRulesTicked()) {
        const firstIdx = state.rulesChecked.findIndex((v) => !v);
        const left = state.rulesChecked.filter((v) => !v).length;
        const msg = hu("needRule")
          .replace("{n}", String(firstIdx + 1))
          .replace("{left}", String(left));
        showFlowToast(msg);
        const card = $(`[data-rule-idx="${firstIdx}"]`);
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          pulseEl(card);
        }
        return;
      }
      showScreen("compensation");
    });
    $("#btn-rules-back").addEventListener("click", () => showScreen("language"));

    const tpHost = $("#third-party-box");
    if (tpHost) {
      tpHost.addEventListener("click", (e) => {
        if (e.target.closest(".help-q")) return;
        const btn = e.target.closest("#third-party-ack, .third-party-ack");
        if (!btn) return;
        const prev = state.thirdPartyAck;
        state.thirdPartyAck = !state.thirdPartyAck;
        btn.classList.toggle("checked", state.thirdPartyAck);
        onContractOptionChanged("thirdPartyAck", prev, state.thirdPartyAck);
        updateCompContinue();
      });
    }

    const compTable = $("#comp-table");
    if (compTable) {
      compTable.addEventListener("click", (e) => {
        if (e.target.closest(".help-q")) return;
        const cell = e.target.closest("[data-plan]");
        if (!cell) return;
        selectPlan(cell.dataset.plan);
      });
      compTable.addEventListener("keydown", (e) => {
        const radio = e.target.closest(".plan-select");
        if (!radio) return;
        const order = ["basic", "cdw", "cdw_noc"];
        const idx = order.indexOf(radio.dataset.plan);
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          selectPlan(order[(idx + 1) % order.length], { focus: true });
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          selectPlan(order[(idx + order.length - 1) % order.length], { focus: true });
        } else if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          selectPlan(radio.dataset.plan);
        }
      });
    }
    $("#btn-comp-next").addEventListener("click", () => {
      if (!state.thirdPartyAck) {
        showFlowToast(hu("needThirdParty"));
        const box = $("#third-party-box");
        if (box) {
          box.scrollIntoView({ behavior: "smooth", block: "center" });
          pulseEl(box);
        }
        return;
      }
      if (!state.plan) {
        showFlowToast(hu("needPlan"));
        const table = $("#comp-table");
        if (table) {
          table.scrollIntoView({ behavior: "smooth", block: "center" });
          pulseEl(table);
          table.querySelectorAll(".plan-select").forEach((btn) => pulseEl(btn));
        }
        return;
      }
      if (!state.compScrolled) {
        showFlowToast(hu("needScroll"));
        const pane = $("#comp-pane");
        if (pane) pane.scrollBy({ top: 240, behavior: "smooth" });
        pulseEl($("#comp-scroll-hint"));
        return;
      }
      showScreen("signature");
    });
    $("#btn-comp-back").addEventListener("click", () => showScreen("rules"));

    const canvas = sigCanvas();
    canvas.addEventListener("pointerdown", startDraw);
    canvas.addEventListener("pointermove", moveDraw);
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);
    canvas.addEventListener("pointerleave", endDraw);
    // Touch events as a fallback when PointerEvent is missing (older WebKit).
    const touchOpts = { passive: false };
    const skipIfPointer = (handler) => (ev) => {
      if ("PointerEvent" in window) return;
      handler(ev);
    };
    canvas.addEventListener("touchstart", skipIfPointer(startDraw), touchOpts);
    canvas.addEventListener("touchmove", skipIfPointer(moveDraw), touchOpts);
    canvas.addEventListener("touchend", skipIfPointer(endDraw), touchOpts);
    canvas.addEventListener("touchcancel", skipIfPointer(endDraw), touchOpts);
    $("#btn-clear-sig").addEventListener("click", clearSignature);
    $("#btn-sign-next").addEventListener("click", () => {
      if (!state.hasStroke) {
        showFlowToast(t("needSign"));
        pulseEl($("#pad-frame"));
        return;
      }
      commitSignature();
      showScreen("summary");
    });
    $("#btn-sign-back").addEventListener("click", () => {
      if (state.hasStroke) snapshotSignature();
      showScreen("compensation");
    });
    const summaryBack = $("#btn-summary-back");
    if (summaryBack) summaryBack.addEventListener("click", () => showScreen("signature"));

    $("#btn-download").addEventListener("click", downloadPdf);
    $("#btn-print").addEventListener("click", openPrintConfirm);
    const printGo = $("#btn-print-go");
    if (printGo) printGo.addEventListener("click", printPdf);
    const printCancel = $("#btn-print-cancel");
    if (printCancel) printCancel.addEventListener("click", closePrintConfirm);
    $("#btn-reset").addEventListener("click", openResetConfirm);
    $("#btn-reset-yes").addEventListener("click", () => { closeResetConfirm(); resetGuest(); });
    $("#btn-reset-no").addEventListener("click", closeResetConfirm);

    window.addEventListener("resize", () => {
      syncVisualViewport();
      if (state.screen === "signature") resizeCanvas();
      if (state.screen === "compensation") updateTableSwipeHint();
    });
    if (window.visualViewport) {
      const onVv = () => {
        syncVisualViewport();
        if (state.screen === "signature") resizeCanvas();
      };
      window.visualViewport.addEventListener("resize", onVv);
      window.visualViewport.addEventListener("scroll", onVv);
    }

    const idleStay = $("#btn-idle-continue");
    if (idleStay) idleStay.addEventListener("click", () => {
      closeIdleModal();
      resetIdleTimer();
    });
    const idleReset = $("#btn-idle-reset");
    if (idleReset) idleReset.addEventListener("click", resetGuest);

    ["pointerdown", "touchstart", "keydown", "click"].forEach((evt) => {
      document.addEventListener(evt, () => resetIdleTimer(), { passive: true, capture: true });
    });
    ["rules-pane", "comp-pane"].forEach((pid) => {
      const el = document.getElementById(pid);
      if (el) el.addEventListener("scroll", () => resetIdleTimer(), { passive: true });
    });

    const helpCloseX = $("#help-close-x");
    if (helpCloseX) helpCloseX.addEventListener("click", closeHelp);
    const helpCloseBtn = $("#help-close-btn");
    if (helpCloseBtn) helpCloseBtn.addEventListener("click", closeHelp);
    const helpModal = $("#help-modal");
    if (helpModal) {
      helpModal.addEventListener("click", (e) => {
        if (e.target === helpModal) closeHelp();
      });
    }

    // Capture so ❓ inside a rule/plan button does not toggle the card.
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".help-q");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      openHelp(btn.getAttribute("data-help"));
    }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const btn = e.target.closest && e.target.closest(".help-q");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      openHelp(btn.getAttribute("data-help"));
    }, true);

    // Prevent pinch-zoom / rubber-band where possible
    document.addEventListener("gesturestart", (e) => e.preventDefault());
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const scriptUrl = new URL("sw.js", document.baseURI);
    navigator.serviceWorker.register(scriptUrl, { scope: "./" }).catch(() => {
      // Best-effort; the app still works online without a worker.
    });
  }

  function syncVisualViewport() {
    const root = document.documentElement;
    const vv = window.visualViewport;
    if (!vv) {
      root.style.setProperty("--vv-height", window.innerHeight + "px");
      root.style.setProperty("--vv-top", "0px");
      root.style.setProperty("--vv-bottom", "0px");
      return;
    }
    const top = Math.max(0, vv.offsetTop);
    const bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    root.style.setProperty("--vv-height", Math.round(vv.height) + "px");
    root.style.setProperty("--vv-top", Math.round(top) + "px");
    root.style.setProperty("--vv-bottom", Math.round(bottom) + "px");
  }

  function init() {
    clearPersistedStaff();
    state.vehicleClass = null;
    syncVisualViewport();
    applyChrome();
    bind();
    showScreen("language");
    registerServiceWorker();
    refreshBuildLabels();
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("controllerchange", refreshBuildLabels);
    }
  }

  // Test helpers for Playwright (draw a signature, read state)
  window.__checkin = {
    getState: () => ({
      ...state,
      pdfUrl: !!state.pdfUrl,
      printReady: !!state.printReady,
      pdfBlob: undefined,
      standalone: isStandaloneDisplay(),
      signatureOnContractChange: SIGNATURE_ON_CONTRACT_CHANGE,
      signatureLen: state.signatureDataUrl ? state.signatureDataUrl.length : 0,
      fuelRequired: FUEL_REQUIRED,
      clearVehicleOnReset: CLEAR_VEHICLE_ON_RESET,
      showPlateToGuest: SHOW_PLATE_TO_GUEST,
      buildId: state.buildId || ""
    }),
    tickAllRules: () => {
      state.rulesChecked = state.rulesChecked.map(() => true);
      document.querySelectorAll(".rule").forEach((el) => el.classList.add("checked"));
      updateRulesProgress();
    },
    tickRule: (idx) => {
      state.rulesChecked[idx] = true;
      const el = document.querySelector(`[data-rule-idx="${idx}"]`);
      if (el) el.classList.add("checked");
      updateRulesProgress();
    },
    loadPrintPreview: async () => {
      if (!state.printReady) {
        let blob = state.pdfBlob;
        if (!blob) blob = await generatePdf();
        else await preparePrintRoot(blob);
      }
      const root = document.getElementById("print-root");
      const pages = root ? root.querySelectorAll(".print-page") : [];
      return {
        pageCount: pages.length,
        ready: !!state.printReady,
        lastHasClass: pages.length ? pages[pages.length - 1].classList.contains("last") : false
      };
    },
    getPdfBase64: async () => {
      let blob = state.pdfBlob;
      if (!blob) blob = await generatePdf();
      const ab = await blob.arrayBuffer();
      const bytes = new Uint8Array(ab);
      let s = "";
      for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return btoa(s);
    },
    setStaff: (fuel, vehicleClass, plateNumber) => {
      // In-memory only: fuel, class and plate are never written to localStorage.
      if (typeof fuel !== "undefined") state.fuel = isValidFuel(fuel) ? fuel : null;
      if (typeof vehicleClass !== "undefined") state.vehicleClass = vehicleClass || null;
      if (typeof plateNumber !== "undefined") state.plateNumber = normalizePlate(plateNumber) || null;
      clearPersistedStaff();
      updateStaffChips();
      syncStaffForm();
      if (state.screen === "compensation") renderCompensation();
      if (state.screen === "rules") renderRules();
      else renderFuelGuide();
    },
    openHelp,
    closeHelp,
    triggerIdleForTest: (seconds) => openIdleWarning(seconds),
    resetGuest,
    drawTestSignature: function (kind) {
      const canvas = sigCanvas();
      resizeCanvas();
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#163048";
      const w = canvas.width, h = canvas.height;
      ctx.lineWidth = Math.max(6, w / 180);
      ctx.beginPath();
      if (kind === "ja") {
        // A stylized "印"-like brush stroke plus a short name flourish
        ctx.moveTo(w * 0.18, h * 0.62);
        ctx.bezierCurveTo(w * 0.22, h * 0.20, w * 0.38, h * 0.18, w * 0.42, h * 0.55);
        ctx.moveTo(w * 0.22, h * 0.40);
        ctx.lineTo(w * 0.48, h * 0.38);
        ctx.moveTo(w * 0.52, h * 0.70);
        ctx.bezierCurveTo(w * 0.62, h * 0.25, w * 0.80, h * 0.30, w * 0.86, h * 0.58);
        ctx.moveTo(w * 0.58, h * 0.48);
        ctx.lineTo(w * 0.84, h * 0.46);
      } else {
        ctx.moveTo(w * 0.10, h * 0.62);
        ctx.bezierCurveTo(w * 0.12, h * 0.20, w * 0.28, h * 0.20, w * 0.30, h * 0.58);
        ctx.bezierCurveTo(w * 0.32, h * 0.82, w * 0.22, h * 0.78, w * 0.20, h * 0.60);
        ctx.moveTo(w * 0.34, h * 0.70);
        ctx.bezierCurveTo(w * 0.42, h * 0.30, w * 0.55, h * 0.30, w * 0.52, h * 0.68);
        ctx.moveTo(w * 0.58, h * 0.72);
        ctx.bezierCurveTo(w * 0.66, h * 0.28, w * 0.86, h * 0.34, w * 0.90, h * 0.58);
        ctx.moveTo(w * 0.62, h * 0.50);
        ctx.lineTo(w * 0.88, h * 0.48);
      }
      ctx.stroke();
      state.hasStroke = true;
      sigNeedsExport = false;
      if (!state.signedAt) state.signedAt = tokyoNow();
      state.signatureDataUrl = exportSignature();
      applySignatureChrome();
      return true;
    }
  };

  document.addEventListener("DOMContentLoaded", init);
})();
