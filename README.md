<div dir="rtl">

# AI-ERP — איי.איי אלקטרוניקה

מערכת ERP קטנה לחנות אלקטרוניקה, בנויה על **n8n** עם סוכני AI: חשבוניות, לידים, שירות לקוחות, דוחות לבעלים ושעון נוכחות. פרויקט גמר בקורס AI Automation של ג'ון ברייס.

**🔗 האפליקציה:** https://nadavsages.github.io/ai-erp/ (עובדת גם בלי מפתח, במצב הדגמה עם נתוני דוגמה)

**🎬 סרטון הדגמה (3:38):** [media/ai-erp-demo.mp4](media/ai-erp-demo.mp4)

**🤖 בוט שירות לקוחות בטלגרם:** [@ai_electronics_support_bot](https://t.me/ai_electronics_support_bot) (אפשר לנסות: מדיניות החזרות, משלוחים, מוצרים)

> English summary at the bottom.

![דף התצוגה](screenshots/showcase.png)

## מה המערכת עושה

| תחום | איך זה עובד |
|---|---|
| **חשבוניות** | תור ב-Postgres (`FOR UPDATE SKIP LOCKED`) ← אימות ומספור אטומי בלי כפילויות ← PDF עברי בדרייב (תיקיות שנה/חודש) ← מייל ללקוח. חשבונית מס או חשבונית מס/קבלה לפי סטטוס התשלום |
| **לידים ומכירות** | טופס באתר / טופס n8n / האפליקציה ← בדיקת כפילויות ← מייל קר שנכתב ע"י AI מהקטלוג (RAG) ← מענה AI כשהליד עונה ← משימה + התראה בטלגרם |
| **שירות לקוחות** | בוט טלגרם עם תפריט כפתורים: הזמנות, חשבוניות (ה-PDF נשלח לצ'אט), החזרות. זיהוי פעם אחת במייל + 4 ספרות טלפון. סוכן AI עונה מה-FAQ ומהקטלוג (Qdrant), ובקשות חריגות עוברות לאישור הבעלים בטלגרם (Human-in-the-loop) |
| **בעלים** | בוט מנהל עם כפתורי דוחות (סיכום יום, הכנסות, גבייה, לידים, משימות, שגיאות) ותדריך בוקר אוטומטי א׳–ה׳ 08:00 |
| **עובדים (בונוס)** | בוט נוכחות: 🟢 כניסה / 🔴 יציאה / 📊 שעות, וחישוב שכר חודשי באפליקציה |
| **שגיאות** | Error Workflow גלובלי ← ErrorLog ב-Airtable + התראה בטלגרם (בלי הצפה: אותה שגיאה פעם ב-30 דק׳) |

## ארכיטקטורה

<div dir="ltr">

```mermaid
flowchart LR
  subgraph Clients[ממשקים]
    APP[אפליקציה React<br/>GitHub Pages]
    SHOP[אתר החנות]
    TGC[בוט לקוחות]
    TGM[בוט מנהל]
    TGE[בוט עובדים]
    MAIL[Gmail]
  end

  subgraph N8N[n8n]
    WF13[WF13 API<br/>x-api-key]
    WF21[WF21 לידים מהאתר]
    WF19[WF19 תשלום דמו]
    WF2[WF2 קליטת לידים]
    WF3[WF3 מייל קר]
    WF4[WF4a/b מענה ללידים]
    WF14[WF14 תור חשבוניות]
    WF1[WF1 אימות ומספור]
    WF8[WF8 PDF + מייל]
    WF5[WF5 בוט לקוחות]
    WF16[WF16 איתור לקוח]
    WF9[WF9 בוט מנהל]
    WF17[WF17 תדריך בוקר]
    WF20[WF20 נוכחות]
    WF00[WF00 שגיאות]
  end

  subgraph Data[נתונים]
    AT[(Airtable)]
    PG[(Postgres<br/>תור + זיכרון)]
    QD[(Qdrant<br/>FAQ + מוצרים)]
    GD[(Google Drive)]
  end

  APP --> WF13
  SHOP --> WF21 --> WF2 --> WF3 --> MAIL
  SHOP --> WF19 --> PG
  MAIL --> WF4
  WF13 --> PG
  WF13 --> WF2
  PG --> WF14 --> WF1 --> WF8 --> GD
  WF8 --> MAIL
  TGC <--> WF5 --> WF16 --> AT
  WF5 --> QD
  WF5 -. אישור חריגה .-> TGM
  TGM <--> WF9 --> AT
  WF17 --> TGM
  TGE <--> WF20 --> AT
  WF00 --> TGM
  WF1 & WF8 & WF13 & WF2 --> AT
```

</div>

### איפה הנתונים נמצאים

| רכיב | תפקיד |
|---|---|
| **Airtable** | מסד הנתונים העסקי: לקוחות, לידים, מוצרים, הזמנות, חשבוניות, עובדים, נוכחות ו-ErrorLog. כל מה שמוצג באפליקציה ובבוטים נקרא משם ונכתב לשם |
| **n8n** | שכבת הלוגיקה. ה-workflows קוראים ל-Airtable ומעדכנים אותו: הפקת חשבונית, עדכון סטטוס הזמנה, זיהוי לקוח, דוחות |
| **האפליקציה** | לא ניגשת ל-Airtable ישירות. היא פונה ל-WF13 עם `x-api-key`, ו-n8n מבצע את הקריאה, כך שהטוקנים נשארים בשרת |
| **Postgres** | תור החשבוניות ומונה המספור (רציף, בלי כפילויות), וזיכרון השיחות של סוכני ה-AI |
| **Qdrant** | בסיס הידע של בוט השירות (FAQ וקטלוג) לחיפוש סמנטי (RAG) |
| **Google Drive** | קובצי ה-PDF של החשבוניות |

## צילומי מסך

| | |
|---|---|
| ![סקירה](screenshots/app-overview.png) | ![חשבוניות](screenshots/app-invoices.png) |
| סקירה: הכנסות, מע"מ, תור ההפקה | חשבוניות: הפקה ידנית ומהזמנה |
| ![לידים](screenshots/app-leads.png) | ![נוכחות ושכר](screenshots/app-payroll.png) |
| לוח לידים לפי סטטוס | נוכחות ושכר לפי חודש |
| ![יומן שגיאות](screenshots/app-errors.png) | ![החנות](screenshots/shop.png) |
| יומן שגיאות עם סימון "טופלה" | אתר החנות (קטלוג, הצעת מחיר, נגישות) |

### הבוטים בטלגרם

| | | |
|---|---|---|
| ![בוט לקוחות](screenshots/telegram/customer-bot.png) | ![בוט מנהל](screenshots/telegram/manager-bot.png) | ![בוט נוכחות](screenshots/telegram/attendance-bot.png) |
| לקוחות: תפריט, כרטיס חשבונית, PDF, תשובת סוכן ([לנסות](https://t.me/ai_electronics_support_bot)) | מנהל: דוחות בלחיצת כפתור | עובדים: כניסה, יציאה, שעות ושכר |

### מליד ועד חשבונית

| | | |
|---|---|---|
| ![מייל מכירות](screenshots/email-cold-sales.png) | ![דף תשלום](screenshots/payment-form.png) | ![חשבונית](screenshots/invoice-pdf.png) |
| מייל קר שנכתב ע"י AI מהקטלוג | דף תשלום (דמו) | חשבונית מס/קבלה שהופקה ונשלחה |

### ה-workflows ב-n8n

| | |
|---|---|
| ![WF5 — בוט שירות לקוחות](screenshots/n8n/WF5-customer-bot.png) | ![WF16 — איתור לקוח](screenshots/n8n/WF16-customer-lookup.png) |
| WF5 — בוט שירות לקוחות | WF16 — איתור לקוח |
| ![WF9 — בוט מנהל](screenshots/n8n/WF9-manager-bot.png) | ![WF20 — שעון נוכחות](screenshots/n8n/WF20-attendance-bot.png) |
| WF9 — בוט מנהל | WF20 — שעון נוכחות |
| ![WF17 — תדריך בוקר](screenshots/n8n/WF17-morning-briefing.png) | ![WF00 — Error Workflow](screenshots/n8n/WF00-error-handler.png) |
| WF17 — תדריך בוקר | WF00 — Error Workflow |
| ![WF13 — API לאפליקציה](screenshots/n8n/WF13-app-api.png) | ![WF14 — תור חשבוניות](screenshots/n8n/WF14-invoice-queue.png) |
| WF13 — API לאפליקציה | WF14 — תור חשבוניות |
| ![WF1 — אימות ומספור חשבונית](screenshots/n8n/WF1-invoice-validation.png) | ![WF8 — הפקת PDF ומייל](screenshots/n8n/WF8-invoice-document.png) |
| WF1 — אימות ומספור חשבונית | WF8 — הפקת PDF ומייל |
| ![WF15 — תיקייה בדרייב](screenshots/n8n/WF15-drive-folder.png) | ![WF19 — דף תשלום](screenshots/n8n/WF19-demo-checkout.png) |
| WF15 — תיקייה בדרייב | WF19 — דף תשלום |
| ![WF2 — קליטת לידים](screenshots/n8n/WF2-lead-intake.png) | ![WF3 — מייל קר](screenshots/n8n/WF3-sales-cold-email.png) |
| WF2 — קליטת לידים | WF3 — מייל קר |
| ![WF4a — בדיקת תשובות](screenshots/n8n/WF4a-sales-check-replies.png) | ![WF4b — מענה AI](screenshots/n8n/WF4b-sales-ai-reply.png) |
| WF4a — בדיקת תשובות | WF4b — מענה AI |
| ![WF18 — טופס צרו קשר](screenshots/n8n/WF18-contact-form.png) | ![WF21 — לידים מהאתר](screenshots/n8n/WF21-shop-leads.png) |
| WF18 — טופס צרו קשר | WF21 — לידים מהאתר |
| ![WF6 — FAQ ל-Qdrant](screenshots/n8n/WF6-faq-to-qdrant.png) | ![WF7 — מוצרים ל-Qdrant](screenshots/n8n/WF7-products-to-qdrant.png) |
| WF6 — FAQ ל-Qdrant | WF7 — מוצרים ל-Qdrant |

## ה-Workflows

כל הקבצים ב-[`workflows/`](workflows/) (Export מ-n8n, בלי מזהי credentials ומזהים פרטיים).

| קובץ | מה הוא עושה |
|---|---|
| WF00 | Error Workflow גלובלי ← ErrorLog + טלגרם, מניעת הצפה |
| WF00b | הקמת טבלאות התור ב-Postgres (הרצה חד-פעמית, [`sql/`](sql/)) |
| WF1 | אימות חשבונית (לקוח, פריטים, מע"מ 18%) ומספור אטומי |
| WF2 | קליטת ליד ובדיקת כפילות לפי מייל |
| WF3 | מייל קר לליד חדש (AI + קטלוג) |
| WF4a / WF4b | זיהוי תשובה מליד ב-Gmail ← מענה AI באותו שרשור |
| WF5 | בוט שירות לקוחות (כפתורים + סוכן + RAG + אישור בעלים) |
| WF6 / WF7 | טעינת FAQ ומוצרים ל-Qdrant |
| WF8 | הפקת PDF (HTML ← Google Doc ← PDF), דרייב, מייל |
| WF9 | בוט מנהל עם כפתורי דוחות |
| WF13 | ה-API של האפליקציה (webhook יחיד, Header Auth) |
| WF14 | עובד התור: חשבונית אחת כל 10 שניות, 3 ניסיונות |
| WF15 | תיקייה בדרייב (מצא או צור) |
| WF16 | איתור לקוח, הזמנות וחשבוניות (כלי לסוכן ולכפתורים) |
| WF17 | תדריך בוקר לבעלים |
| WF18 | טופס "צרו קשר" |
| WF19 | דף תשלום (דמו, בלי פרטי כרטיס) ← הזמנה + חשבונית מס/קבלה |
| WF20 | שעון נוכחות בטלגרם |
| WF21 | קליטת לידים מאתר החנות (ולידציה + honeypot) |

## טיפול בשגיאות

1. **חשבונית לא תקינה** (לקוח לא קיים, תאריך עתידי או לפני החשבונית האחרונה) ← סטטוס Error + סיבה בעברית + משימה לתיקון.
2. **כשל בהפקה** (דרייב / מייל) ← עד 3 ניסיונות בתור, אחר כך failed + משימה. חשבונית שנתקעה מעל 5 דקות חוזרת לתור.
3. **Error Workflow גלובלי** לכל התהליכים ← ErrorLog + התראה בטלגרם, ומסך "יומן שגיאות" באפליקציה.
4. **API** מחזיר 400 לבקשה לא תקינה ו-500 עם הודעה לכל תקלה. הבוטים שולחים ללקוח הודעת התנצלות עם טלפון במקום לשתוק.

## אבטחה

- האפליקציה לא מחזיקה שום טוקן של Airtable או OpenAI. כל הגישה עוברת דרך WF13 עם מפתח `x-api-key` שהמשתמש מזין (נשמר רק בדפדפן שלו).
- בוט המנהל עונה רק ל-Chat ID של הבעלים. בוט הלקוחות לא מוסר פרטי הזמנה בלי זיהוי.
- ה-Exports נוקו מ-credential IDs, Base ID, Chat ID ומזהי דרייב (`YOUR_...`).

## הרצה

**האפליקציה:**
<div dir="ltr">

```bash
cd app && npm install && npm run dev
```

</div>
בדיקות: `npm test` (חישובי מע"מ, פריטים ושכר). Push ל-`main` מריץ בדיקות, build ופריסה ל-GitHub Pages ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)).

**ה-workflows:** Import של קבצי `workflows/` ל-n8n, חיבור credentials (Airtable, OpenAI, Telegram ×3, Gmail, Google Drive, Postgres, Qdrant), החלפת ערכי `YOUR_...`, הרצת WF00b פעם אחת ואז WF6 ו-WF7.

## מבנה הריפו

<div dir="ltr">

```
app/         אפליקציית React + Vite + TypeScript (תצוגה, מערכת ניהול, חנות)
workflows/   Export של כל ה-workflows
docs/        מסמכי ה-RAG (FAQ) וסיכום שיעור
templates/   תבנית החשבונית
sql/         טבלאות התור ב-Postgres
screenshots/ צילומי מסך
```

</div>


</div>

---

## English summary

**AI-ERP** is a small ERP for an Israeli electronics store, built on **n8n** with AI agents.

- **Invoices:** a Postgres queue, atomic numbering with no gaps or duplicates, Hebrew PDFs on Google Drive, and an email to the customer.
- **Leads:** duplicate check, then an AI cold email built from the product catalog (RAG), then an AI reply in the same thread when the lead answers.
- **Telegram customer bot** ([@ai_electronics_support_bot](https://t.me/ai_electronics_support_bot)): inline menus and one-time verification. The agent answers from Qdrant FAQ and product RAG, and asks the owner for approval on policy exceptions.
- **Owner bot:** report buttons plus a morning briefing.
- **Employee bot:** clock in/out, with payroll shown in the app.
- **Error handling:** a global error workflow writes to an error log and sends Telegram alerts with throttling.

The React/TypeScript app talks only to one authenticated n8n webhook and runs in demo mode without a key.
