# راهنمای انجام مراحل GitHub برای فاز سوم

این سند دستورها و متن‌های آماده برای بخش‌هایی است که باید در GitHub انجام شوند. مخزن محلی و شاخه `feature/task-priority` آماده است. بخش‌های GitHub هنوز انجام نشده‌اند و پس از انجام، خروجی هر مرحله در همین سند یا در Issue و Pull Request ثبت می‌شود.

**جای‌نگهدارها:** `<USERNAME>` نام کاربری GitHub عضو اول، `<REPO>` نام مخزن، `<N>` شماره Issue درخواست تغییر.

## ۰. پیش‌نیاز: مخزن عمومی و دسترسی هر دو عضو

۱. عضو اول در GitHub یک مخزن **عمومی** با نام `<REPO>` می‌سازد (بدون README، بدون `.gitignore` و بدون License تا تاریخچه محلی با آن تداخل نکند).

۲. در `Settings → Collaborators` عضو دوم را با نام کاربری خودش اضافه می‌کند.

۳. عضو دوم دعوت ایمیل یا GitHub را می‌پذیرد.

## ۱. ارسال خط مبنا و شاخه‌ها به مخزن راه دور

در پوشه پروژه (ترمینال Git Bash یا PowerShell):

```bash
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
git push origin feature/task-priority
git push origin v1.0.0
```

بررسی: در GitHub باید شاخه‌های `main` و `feature/task-priority`، برچسب `v1.0.0` و مخزن خط مبنا دیده شود. Commit خط مبنا: «chore: ثبت خط مبنا نسخه 1.0.0 (پایان فاز دوم)».

## ۲. ساخت برچسب‌ها (Labels)

در `Issues → Labels` این برچسب‌ها ساخته شوند:

- `type: change-request`
- `priority: high`
- `status: open`
- `status: done`

## ۳. ثبت درخواست تغییر (Issue)

یک Issue جدید با متن بخش ۹ فایل [change-request.md](change-request.md) ساخته شود و برچسب‌های `type: change-request`، `priority: high` و `status: open` به آن داده شود. شماره Issue همان شناسه درخواست تغییر است: `<N>`.

سپس این دو Comment زیر Issue نوشته شود:

**Comment 1 — تحلیل تأثیر تغییر (خلاصه):**

```text
### تحلیل تأثیر تغییر (CR-1)

بخش‌های تحت تأثیر:
- پایگاه داده: افزودن ستون priority با پیش‌فرض medium و قید CHECK؛ مهاجرت خودکار با PRAGMA user_version؛ داده‌های قبلی حفظ می‌شوند.
- کد سرور: src/migrations.js (جدید)، src/db.js، src/validation.js، src/taskStore.js، src/routes/tasks.js
- رابط کاربری: public/index.html، public/app.js، public/styles.css (فیلد انتخاب اولویت در ثبت و ویرایش، نشان اولویت روی کارت)
- آزمون و مستندات: tests/phase3.test.js (۸ آزمون جدید)، آزمون رگرسیون ۴۱ مورد، README و docs/phase3

تلاش تقریبی: ۸ ساعت (۵ Story Point)
ریسک‌ها: از دست رفتن داده هنگام مهاجرت (کاهش: فقط ADD COLUMN، تراکنش، آزمون روی کپی داده)، سازگاری کلاینت قدیمی (کاهش: حفظ مقدار فعلی در صورت نبود فیلد)، مقدار نامعتبر (کاهش: اعتبارسنجی سرور و CHECK)
جزئیات کامل: docs/phase3/impact-analysis.md در شاخه feature/task-priority
```

**Comment 2 — نتیجه بررسی و تأیید دو عضو:**

```text
### نتیجه بررسی تیم
- عضو اول (حنانه اکبری): تحلیل تأثیر بررسی شد؛ تغییر تأیید شد. تاریخ: ۶ دی ۱۴۰۵
- عضو دوم (نام و نام کاربری): تحلیل تأثیر بررسی شد؛ تغییر تأیید شد. تاریخ: ...
تصمیم: پیاده‌سازی در شاخه feature/task-priority آغاز می‌شود.
```

## ۴. ایجاد Pull Request

از شاخه `feature/task-priority` به `main` یک Pull Request ساخته شود:

**عنوان:**

```text
افزودن اولویت وظیفه (Task Priority) — Closes #<N>
```

**توضیحات:**

```text
## شرح تغییرات
- افزودن ستون priority (low | medium | high، پیش‌فرض medium) به جدول tasks با مهاجرت خودکار از نسخه 1.0.0
- پذیرش و برگرداندن فیلد priority در API؛ حفظ مقدار فعلی در ویرایش بدون فیلد اولویت
- فیلد انتخاب اولویت در فرم ثبت و ویرایش و نمایش نشان اولویت روی کارت وظیفه
- ۸ آزمون جدید (TC-28 تا TC-35) شامل دو آزمون الزامی قابلیت جدید و آزمون مهاجرت داده
- به‌روزرسانی README، فهرست محصول، راهنمای کامل و مستندات docs/phase3

## بخش‌های اصلی تحت تأثیر
- پایگاه داده: src/migrations.js، src/db.js
- API: src/validation.js، src/taskStore.js، src/routes/tasks.js
- رابط کاربری: public/index.html، public/app.js، public/styles.css
- آزمون: tests/phase3.test.js

## ارتباط با درخواست تغییر
Closes #<N>

## نتیجه آزمون‌ها
- npm test: 49 از 49 موفق
- npm run test:regression: 41 از 41 موفق
- مهاجرت روی کپی پایگاه داده واقعی: 3 وظیفه حفظ شد، اولویت همه medium
```

عبارت `Closes #<N>` باعث می‌شود پس از ادغام، Issue به‌صورت خودکار بسته شود.

## ۵. بازبینی کد توسط عضو دیگر تیم

عضو دوم در تب `Files changed` کد را بررسی و نتیجه را در Pull Request ثبت می‌کند. نمونه Comment:

```text
### بازبینی کد
- منطق پیش‌فرض medium و حفظ اولویت در ویرایش درست است.
- اعتبارسنجی فقط low، medium و high را می‌پذیرد.
- مهاجرت فقط ADD COLUMN است و داده‌ها حذف نمی‌شوند.
- آزمون‌های TC-28 و TC-29 با معیارهای پذیرش مطابقت دارند.
- پیشنهاد اصلاحی: ...
نتیجه: تأیید (Approve) / نیاز به اصلاح
```

اگر اصلاحی لازم بود، عضو اول Commit جدید در همان شاخه می‌سازد و Push می‌کند و عضو دوم دوباره بررسی می‌کند.

## ۶. ادغام (Merge)

پس از موفقیت آزمون‌ها و تأیید دو عضو:

۱. دکمه `Merge pull request` و انتخاب `Create a merge commit`.

۲. پس از ادغام، شاخه `feature/task-priority` از مخزن راه دور حذف شود (`Delete branch`).

۳. بررسی شود Issue با شماره `<N>` بسته شده است. اگر بسته نشد، دستی بسته شود و برچسب به `status: done` تغییر کند.

## ۷. به‌روزرسانی مخزن محلی

```bash
git checkout main
git pull origin main
git branch -d feature/task-priority
```

## ۸. ساخت نسخه و Release

۱. ساخت برچسب نسخه جدید روی Commit ادغام در `main`:

```bash
git tag -a v1.1.0 -m "نسخه 1.1.0 - افزودن اولویت وظیفه"
git push origin v1.1.0
```

۲. در GitHub: `Releases → Draft a new release`:

- **Choose a tag:** `v1.1.0`
- **Target:** `main`
- **Release title:** `v1.1.0 — افزودن اولویت وظیفه`
- **Describe this release:** متن [release-notes.md](release-notes.md)
- تیک `Set as the latest release` و سپس `Publish release`

## ۹. چک‌لیست تحویل فاز سوم

- [ ] مخزن GitHub عمومی است.
- [ ] هر دو عضو به مخزن دسترسی دارند.
- [ ] شاخه `main` و تاریخچه Commitها به مخزن راه دور ارسال شده است.
- [ ] برچسب `v1.0.0` روی Commit خط مبنا در GitHub دیده می‌شود.
- [ ] Issue درخواست تغییر با شناسه، عنوان، شرح، دلیل، اولویت، معیارهای پذیرش و وضعیت ثبت شده است.
- [ ] تحلیل تأثیر و تأیید دو عضو در Issue ثبت شده است.
- [ ] شاخه `feature/task-priority` در GitHub وجود داشته و پس از ادغام حذف شده است.
- [ ] Pull Request با شرح تغییرات، بخش‌های تحت تأثیر و `Closes #<N>` ثبت شده است.
- [ ] بازبینی عضو دیگر و تأییدها در Pull Request ثبت شده است.
- [ ] Issue پس از ادغام بسته شده است.
- [ ] برچسب `v1.1.0` و Release با یادداشت انتشار منتشر شده است.
- [ ] هر دو عضو دست‌کم یک Commit واقعی با حساب خود در مخزن دارند.
- [ ] شاخه `main` محلی با `git pull` به‌روز شده است.
