# ARX Code desktop preview

The existing build and release workflows package the CLI with the web UI skipped.
The CLI has ARX naming, task contracts and verification reports. The native
desktop is upstream Rune. A CLI build says nothing about whether Rune starts.

The manual **ARX Code desktop previews** workflow applies a small overlay in
a fresh checkout. It builds Rune with the native CLI beside it and uploads
artifacts only. The preview version is 0.1 plus the workflow run number.
The DMG, MSI, DEB, RPM and compressed tar archive are unsigned previews.
The owner still needs to choose signing identities and a release version.

## Work on a project

Open a trusted Git project with a commit. Choose **New worktree** in the
branch menu before sending the first prompt. Repeat for each job. The live
composer keeps the draft if you select an existing folder. This check does
not isolate older sessions, other clients or remote servers.

Use the project sidebar to switch sessions. Inspect tool calls in the
timeline and open the terminal from the panel menu. In Review, select the
Git source and a file. Open the command palette.

- **Stage selected file** adds the file to the job's index.
- **Set aside selected changes** saves the file in Git stash and removes its
  unstaged changes. Stashes are shared by the repository. Inspect the stash
  before restoring it.
- **ARX Code updates** shows the installed version and asks before opening
  GitHub Releases. Downloads and installation are manual.

Review commands require Git on PATH, an idle local session and a linked
worktree root. They handle a single modified, deleted or new file. Use the
terminal for conflicts, partial staging and renames. Check the command and
path in the confirmation window. Staging does not merge a job.

## Models and permissions

Start the app with both `ARX_MODEL_URL` and `ARX_MODEL_ID` in its environment
to add an OpenAI-compatible provider. Use the server's base URL including
its API path and the exact model ID it serves. Select the model in Rune.
Use HTTPS for remote services. Keep credentials out of the URL.

The bundled server requests approval for tool use, skips project config
and disables model catalog refresh. Review each shell command. An approved
command can access the network and files outside the worktree. Git hooks,
provider traffic, existing permissions and an already running server are
outside this control. Use trusted projects only.

## فارسی

در پروژهٔ گیت که دست‌کم یک ثبت دارد، از منوی شاخه برای هر کار یک پوشهٔ کاری
جدید بسازید. نشست‌ها را از نوار کناری انتخاب کنید. فرمان‌های عامل در تاریخچهٔ
نشست دیده می‌شوند. پایانه از منوی پنل باز می‌شود.

در بخش بازبینی، گیت و سپس فایل را انتخاب کنید. از فهرست فرمان‌ها، فایل را
برای ثبت آماده کنید یا تغییراتش را کنار بگذارید. تغییرات کنارگذاشته‌شده در
فهرست مشترک stash مخزن می‌مانند. پیش از بازگردانی، مورد درست را بررسی کنید.
این فرمان‌ها برای نشست محلیِ بیکار و یک فایل جدید، تغییرکرده یا حذف‌شده
هستند. برای رفع تداخل یا ثبت بخشی از فایل، از پایانه استفاده کنید.

برای افزودن مدل محلی یا سرویس سازگار با OpenAI، هنگام اجرای برنامه آدرس
پایه را در `ARX_MODEL_URL` و شناسهٔ مدل را در `ARX_MODEL_ID` قرار دهید.
سپس مدل را انتخاب کنید. برای سرویس راه دور از HTTPS استفاده کنید.

پیش از تأیید هر فرمان، مسیر و کاری را که انجام می‌دهد بخوانید. فرمان
تأییدشده می‌تواند به شبکه و فایل‌های بیرون از پروژه دسترسی داشته باشد.
نشست‌های قبلی و سرورهای دیگر ممکن است تنظیمات متفاوتی داشته باشند.

فرمان «به‌روزرسانی ARX Code» نسخهٔ فعلی را نشان می‌دهد و با تأیید شما
صفحهٔ انتشار گیت‌هاب را باز می‌کند. دریافت و نصب دستی است. بسته‌های
پیش‌نمایش هنوز امضای انتشار ندارند.
