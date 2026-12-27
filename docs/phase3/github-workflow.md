# راهنمای انجام مراحل GitHub برای فاز سوم

این سند دستورها و متن‌های آماده برای بخش‌هایی است که باید در GitHub انجام شوند. مخزن محلی و شاخه `feature/task-priority` آماده است. بخش‌های GitHub هنوز انجام نشده‌اند و پس از انجام، خروجی هر مرحله در همین سند یا در Issue و Pull Request ثبت می‌شود.

**توجه:** صورت پروژه مشارکت دو عضو با حساب‌های مستقل را خواسته است، ولی این پروژه **تک‌نفره** انجام می‌شود و عضو دومی وجود ندارد. بنابراین همه نقش‌ها (درخواست‌کننده، توسعه‌دهنده و بازبین) را حنانه اکبری با یک حساب GitHub انجام می‌دهد و سوابق آن در Issue و Pull Request ثبت می‌شود.

**جای‌نگهدارها:** `<USERNAME>` نام کاربری GitHub، `<REPO>` نام مخزن، `<N>` شماره Issue درخواست تغییر.

## ۰. پیش‌نیاز: ساخت مخزن عمومی

در GitHub یک مخزن **عمومی (Public)** با نام `<REPO>` ساخته شود. هنگام ساخت، گزینه‌های README، `.gitignore` و License انتخاب نشوند تا تاریخچه محلی با آن‌ها تداخل نکند.

## ۱. ارسال خط مبنا و شاخه‌ها به مخزن راه دور

در پوشه پروژه (ترمینال Git Bash یا PowerShell):

```bash
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
git push origin feature/task-priority
git push origin v1.0.0
```

بررسی: در GitHub باید شاخه‌های `main` و `feature/task-priority`، برچسب `v1.0.0` و Commit خط مبنا («chore: ثبت خط مبنا نسخه 1.0.0 (پایان فاز دوم)») دیده شود.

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

**Comment 2 — نتیجه بررسی و تأیید پیش از پیاده‌سازی:**

```text
### نتیجه بررسی و تصمیم
پروژه تک‌نفره است؛ بررسی تحلیل تأثیر و تأیید تغییر را حنانه اکبری انجام داد.
تحلیل تأثیر بررسی شد؛ تغییر تأیید شد. تاریخ: ۶ دی ۱۴۰۵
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

## ۵. بازبینی کد در Pull Request

چون پروژه تک‌نفره است، بازبین جدا وجود ندارد. بازبینی با چک‌لیست [code-review.md](code-review.md) در تب `Files changed` انجام و نتیجه به‌صورت Comment در Pull Request ثبت می‌شود. GitHub اجازه Approve کردن Pull Request خودی را نمی‌دهد؛ پس تأیید به‌صورت Comment نوشته می‌شود و سپس Merge انجام می‌شود.

نمونه Comment بازبینی:

```text
### بازبینی کد (پروژه تک‌نفره)
- منطق پیش‌فرض medium و حفظ اولویت در ویرایش درست است.
- اعتبارسنجی فقط low، medium و high را می‌پذیرد.
- مهاجرت فقط ADD COLUMN است و داده‌ها حذف نمی‌شوند.
- آزمون‌های TC-28 و TC-29 با معیارهای پذیرش مطابقت دارند.
- بررسی دستی رابط کاربری در مرورگر انجام شد.
نتیجه: تأیید شد.
```

اگر اصلاحی لازم بود، Commit جدید در همان شاخه ساخته و Push می‌شود و بازبینی دوباره ثبت می‌شود.

## ۶. ادغام (Merge)

پس از موفقیت آزمون‌ها و ثبت نتیجه بازبینی:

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
- [ ] شاخه `main` و تاریخچه Commitها به مخزن راه دور ارسال شده است.
- [ ] برچسب `v1.0.0` روی Commit خط مبنا در GitHub دیده می‌شود.
- [ ] Issue درخواست تغییر با شناسه، عنوان، شرح، دلیل، اولویت، معیارهای پذیرش و وضعیت ثبت شده است.
- [ ] تحلیل تأثیر و نتیجه بررسی در Issue ثبت شده است.
- [ ] شاخه `feature/task-priority` در GitHub وجود داشته و پس از ادغام حذف شده است.
- [ ] Pull Request با شرح تغییرات، بخش‌های تحت تأثیر و `Closes #<N>` ثبت شده است.
- [ ] نتیجه بازبینی کد و تأیید در Pull Request ثبت شده است.
- [ ] Issue پس از ادغام بسته شده است.
- [ ] برچسب `v1.1.0` و Release با یادداشت انتشار منتشر شده است.
- [ ] شاخه `main` محلی با `git pull` به‌روز شده است.
- [ ] در Issue یا Pull Request نوشته شده است که پروژه تک‌نفره انجام می‌شود و عضو دومی وجود ندارد.
