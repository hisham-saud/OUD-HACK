<p align="center"><img src="studio/brand.svg" width="84" alt=""></p>

<h1 align="center">OUD-HACK · عود هاك</h1>

<p align="center" dir="rtl">
  <strong>حوّل أي نوتة موسيقية أو كتاب أو منهج لتعليم العود إلى دروس تفاعلية قابلة للعزف والتدريب<br>مع الإيقاعات التي تختارها.</strong>
</p>

<p align="center">
  <a href="https://github.com/hisham-saud/OUD-HACK/releases/download/v0.1.0/OUD-HACK-0.1.0-Windows-x64-Setup.zip"><img src="docs/windows.svg" height="40" alt="تنزيل حزمة التثبيت لويندوز 64 بت"></a>
  &nbsp;
  <a href="https://github.com/hisham-saud/OUD-HACK/releases/tag/v0.1.0"><img src="docs/release.svg" height="40" alt="الإصدار الأول v0.1.0"></a>
</p>

<p align="center"><a href="#english">English</a> &nbsp; · &nbsp; <a href="docs/setup.md">دليل التثبيت</a> &nbsp; · &nbsp; <a href="AGENTS.md">Codex</a> &nbsp; · &nbsp; <a href="CLAUDE.md">Claude Code</a></p>

<a href="docs/screenshots/practice.png"><img src="docs/screenshots/practice.png" alt="مقدمة «ليلة خميس» في عود هاك، مع تحديد المازورتين ٢ و٣ ولوحة التدريب التي تعرض اتجاه الريشة والسرعة عند ٧٦ نبضة في الدقيقة" width="100%"></a>

<div dir="rtl">

## طريقة التثبيت

على ويندوز 64 بت، كل ما تحتاجه هو مساعد ذكي مثل **Codex** أو **Claude Code** وملف PDF للنوتة الموسيقية أو المنهج الذي ترغب في تعلّمه.

1. أعطِ المساعد الذكي [رابط المستودع](https://github.com/hisham-saud/OUD-HACK).
2. أرفق ملف PDF تملك حق استخدامه.
3. اطلب منه تثبيت التطبيق وتحويل المحتوى الموسيقي إلى دروس وتمارين تفاعلية مع مراجعتها على الصفحات الأصلية.
4. اختر الإيقاع الذي تريده واطلب من المساعد إضافته إلى التمرين المناسب.

**انسخ هذا الطلب إلى مساعدك**

> ثبّت عود هاك من https://github.com/hisham-saud/OUD-HACK واتبع تعليمات AGENTS.md. راجع ملف PDF المرفق كاملًا، وحافظ على صفحاته كما هي. جهّز التمارين التفاعلية واختبرها، وأخبرني بأي موضع يحتاج إلى مراجعة. أضف الإيقاع الذي أطلبه حيث يناسب التمرين.

**للتثبيت بنفسك**، [نزّل حزمة ويندوز](https://github.com/hisham-saud/OUD-HACK/releases/download/v0.1.0/OUD-HACK-0.1.0-Windows-x64-Setup.zip)، وفكّ الضغط في مجلد جديد، ثم شغّل <code>Install.cmd</code>. بعد اكتمال التثبيت افتح <code>Windows\Oud-Hack.exe</code>. يحتاج التثبيت الأول إلى الإنترنت. [خطوات التثبيت بالتفصيل](docs/setup.md)

تبدأ المكتبة فارغة. يمكنك قراءة ملفك مباشرة من **Library** عبر **Add or relink PDF**. للعزف التفاعلي، يُعِدّ المساعد ملفًا منفصلًا يربط النغمات والموازير بمواضعها على الصفحة. تتوقف دقة التحويل على وضوح المصدر ومراجعته.

## وش فيه؟

### من الصفحة إلى العزف

- نظّم الكتب والمناهج والأغنيات في مكتبة واحدة، وارجع إلى الصفحة الأصلية في أي وقت.
- استمع إلى النوتة أو التمرين، وتابع موضع العزف واتجاه الريشة ورقم الإصبع والوتر متى توفرت في الدرس.
- تدرّب على ثلاث مراحل، **القراءة** ثم **العزف** ثم **العزف والغناء**. لكل مرحلة سرعتها ومقطعها وملاحظاتها.
- حدّد نغمة أو اسحب على عدة موازير، وكرّر المقطع بسرعة من ٢٠ إلى ٢٤٠ نبضة في الدقيقة. انقل المقطع إلى المرحلة التالية بزر **Carry phrase**.

<table dir="rtl">
<tr>
<th width="33%" align="center">القراءة</th>
<th width="33%" align="center">العزف</th>
<th width="33%" align="center">العزف والغناء</th>
</tr>
<tr>
<td align="center" valign="top"><a href="docs/screenshots/read.png"><img src="docs/screenshots/read.png" alt="القراءة بسرعة ٦٤ نبضة واتجاه الريشة لأسفل" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/play.png"><img src="docs/screenshots/play.png" alt="تكرار المازورتين ٢ و٣ مع الإيقاع والمترونوم" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/play-sing.png"><img src="docs/screenshots/play-sing.png" alt="العزف والغناء مع إشارة الريشة لأعلى ورقم الإصبع والوتر" width="100%"></a></td>
</tr>
</table>

### اضبط الصوت على دوزان عودك

- ارفع اللحن أو اخفضه بأنصاف الدرجات من ‎−٢ إلى ‎+٢. تبقى النوتة المكتوبة وملف MIDI على طبقتهما.
- في الدروس المزوّدة بإيقاع، اختر المترونوم أو الإيقاع المصاحب أو الاثنين معًا. يمكنك استخدام أصوات الدُم والتَك المدمجة أو تحميل عيناتك الخاصة.
- تحكّم في مستوى اللحن والإيقاع وصوت العدّ التمهيدي، وخصّص صوت المترونوم وطول النبضة وتقسيماتها.
- صدّر التمرين كاملًا أو المقطع المحدّد بصيغة MIDI.

<table dir="rtl">
<tr>
<th width="33%" align="center">رفع الطبقة ‎+2</th>
<th width="33%" align="center">خفض الطبقة ‎−1</th>
<th width="33%" align="center">المترونوم والإيقاع</th>
</tr>
<tr>
<td align="center" valign="top"><a href="docs/screenshots/tuning-plus.png"><img src="docs/screenshots/tuning-plus.png" alt="ضبط صوت اللحن والإيقاع والعدّ ورفع اللحن نصفَي درجة" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/tuning-minus.png"><img src="docs/screenshots/tuning-minus.png" alt="خفض اللحن نصف درجة في الوضع الداكن" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/rhythm.png"><img src="docs/screenshots/rhythm.png" alt="صوت المترونوم والعدّ التمهيدي وأصوات الدُم والتَك المدمجة" width="100%"></a></td>
</tr>
</table>

### رتّب أسبوعك وتابع تقدّمك

- اكتب خطتك اليومية أو الأسبوعية في **Phase notes**. المثال أدناه خطة يكتبها المتدرّب بنفسه.
- راجع وقت اليوم وإجمالي التدريب وتفاصيل كل تمرين في التقويم. اضغط **Finish today** لاحتساب اليوم ضمن سلسلة الاستمرارية.
- استكمل من حيث توقفت مع حفظ إعدادات التمرين وتقدّم كل مرحلة على جهازك.
- اختر لوحة تدريب فاتحة أو داكنة أو متوافقة مع النظام، وخصّص لوني الورق والحبر بشكل مستقل.

<table dir="rtl">
<tr>
<th width="29%">المكتبة وألوان القراءة</th>
<th width="36%">سجل التدريب</th>
<th width="35%">خطة أسبوعية في الملاحظات</th>
</tr>
<tr>
<td valign="top" align="center"><a href="docs/screenshots/library.png"><img src="docs/screenshots/library.png" alt="قائمة الكتب والأغنيات" width="95%"></a><br><br><a href="docs/screenshots/colors.png"><img src="docs/screenshots/colors.png" alt="الألوان الأصلية والرمادية والفحمية والسوداء والمخصصة" width="95%"></a></td>
<td valign="top" align="center"><a href="docs/screenshots/history.png"><img src="docs/screenshots/history.png" alt="أيام التدريب والوقت لكل تمرين والاستمرارية" width="100%"></a></td>
<td valign="top" align="center"><a href="docs/screenshots/weekly-notes.png"><img src="docs/screenshots/weekly-notes.png" alt="مثال لخطة كتبها المتدرّب في ملاحظات مرحلة العزف" width="100%"></a></td>
</tr>
</table>

تعرض الصور مقتطفًا من مقدمة «ليلة خميس» لمحمد عبده. التقطناها في ملف تجريبي معزول، وسجل التدريب الظاهر فيها خاص بالتجربة. لا تتضمن حزمة التثبيت كتبًا أو أغنيات.

**تجربة تعليمية تفاعلية بعيدًا عن الأساليب التقليدية والجامدة في تعلّم العود.**

</div>

---

## English

<p align="center"><strong>Turn any sheet music, oud method book, or curriculum into interactive oud lessons and practice exercises with your choice of rhythmic accompaniment.</strong></p>

<p align="center"><a href="https://github.com/hisham-saud/OUD-HACK/releases/download/v0.1.0/OUD-HACK-0.1.0-Windows-x64-Setup.zip">Download Windows x64 setup</a> &nbsp; · &nbsp; <a href="https://github.com/hisham-saud/OUD-HACK/releases/tag/v0.1.0">Release notes</a> &nbsp; · &nbsp; <a href="docs/setup.md">Installation guide</a></p>

<a href="docs/screenshots/dark.png"><img src="docs/screenshots/dark.png" alt="The opening of Laylat Khamis (ليلة خميس) in OUD-HACK’s dark mode, with the playhead on the first staff and the Play & Sing panel at 84 BPM" width="100%"></a>

### Installation

On 64-bit Windows, start with a coding assistant such as **Codex** or **Claude Code** and a PDF of the score or method you want to study.

1. Give your assistant [this repository](https://github.com/hisham-saud/OUD-HACK).
2. Attach a PDF you have permission to use.
3. Ask the assistant to install the app, prepare interactive lessons and check them against the original pages.
4. Name your preferred rhythm and ask the assistant to add it to the passages where it fits.

**A prompt you can use**

> Install OUD-HACK from https://github.com/hisham-saud/OUD-HACK and follow AGENTS.md. Review the entire attached PDF, preserve its pages and prepare interactive lessons. Test the lessons and flag any passages that need review. Add my requested rhythm where it fits.

**Installing it yourself?** Extract the [Windows setup ZIP](https://github.com/hisham-saud/OUD-HACK/releases/download/v0.1.0/OUD-HACK-0.1.0-Windows-x64-Setup.zip) into a new folder and run `Install.cmd`. After setup passes, open `Windows\Oud-Hack.exe`. Setup downloads its tools and runtime on first use. The reader and playback work offline. See [setup and troubleshooting](docs/setup.md).

The library starts empty. **Library → Add or relink PDF** opens a score for reading. Interactive playback requires a separate map, prepared by the assistant, that connects notes and measures to their positions on the page. Coverage depends on the quality of the source and its review.

### What you can do

**Practice from the page**

- Organize books, courses and songs in one library. Switch back to the original page with **O**.
- Listen and follow the playhead with risha direction, finger number and string cues where mapped.
- Work through **Read**, **Play** and **Play & Sing**. Each phase remembers its own tempo, selection, notes and completion status.
- Select one note or drag across measures, loop the phrase and adjust the tempo from 20 to 240 BPM. Use **Carry phrase** to take the same passage into the next phase.

<details>
<summary>See the three practice phases, risha cues, looping and tempo</summary>

<table>
<tr>
<th width="33%" align="center">Read</th>
<th width="33%" align="center">Play</th>
<th width="33%" align="center">Play &amp; Sing</th>
</tr>
<tr>
<td align="center" valign="top"><a href="docs/screenshots/read.png"><img src="docs/screenshots/read.png" alt="Read at 64 BPM with a downstroke on the D string" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/play.png"><img src="docs/screenshots/play.png" alt="Bars 2–3 on a loop with the click and rhythm" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/play-sing.png"><img src="docs/screenshots/play-sing.png" alt="An upstroke at 84 BPM with finger and string cues" width="100%"></a></td>
</tr>
</table>

</details>

**Match your oud and rhythm**

- Adjust the melody from −2 to +2 semitones while keeping the written score and MIDI unchanged.
- On lessons with accompaniment, choose **Click**, **Iqa’** or **Both**. Use the built-in Dom and Tak sounds or load your own authorized WAV one-shots.
- Mix the melody, click or rhythm, and count-in voice separately. Choose the metronome sound, decay, accent and subdivisions.
- Export the full exercise or just the selected phrase as MIDI.

<details>
<summary>See positive and negative tuning, sound levels and percussion settings</summary>

<table>
<tr>
<th width="33%" align="center">Tune up · +2</th>
<th width="33%" align="center">Tune down · −1</th>
<th width="33%" align="center">Click &amp; rhythm</th>
</tr>
<tr>
<td align="center" valign="top"><a href="docs/screenshots/tuning-plus.png"><img src="docs/screenshots/tuning-plus.png" alt="Separate levels and a two-semitone increase" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/tuning-minus.png"><img src="docs/screenshots/tuning-minus.png" alt="Melody tuning down by one semitone" width="100%"></a></td>
<td align="center" valign="top"><a href="docs/screenshots/rhythm.png"><img src="docs/screenshots/rhythm.png" alt="Click timbre, count-in options and built-in Dom and Tak sounds" width="100%"></a></td>
</tr>
</table>

</details>

**Plan and track practice**

- Write a daily or weekly plan in **Phase notes**. The example shows a sample schedule saved with the exercise.
- Review today's time, total practice, time per exercise and your current and best streaks. Select **Finish today** to count the day toward your streak.
- Resume where you left off with settings and progress saved locally.
- Choose light, dark or system appearance for the panel and set independent paper and ink colors for the score.

<details>
<summary>See the library, reading presets, practice history and a weekly plan</summary>

<table>
<tr>
<th width="29%">Library &amp; colors</th>
<th width="36%">Practice history</th>
<th width="35%">Weekly plan in notes</th>
</tr>
<tr>
<td valign="top" align="center"><a href="docs/screenshots/library.png"><img src="docs/screenshots/library.png" alt="Books and Songs dropdown" width="95%"></a><br><br><a href="docs/screenshots/colors.png"><img src="docs/screenshots/colors.png" alt="Reading presets and custom colors" width="95%"></a></td>
<td valign="top" align="center"><a href="docs/screenshots/history.png"><img src="docs/screenshots/history.png" alt="Calendar, practice time per item and streaks" width="100%"></a></td>
<td valign="top" align="center"><a href="docs/screenshots/weekly-notes.png"><img src="docs/screenshots/weekly-notes.png" alt="Example of a seven-day plan typed into Phase notes" width="100%"></a></td>
</tr>
</table>

</details>

The screenshots show the opening of “Laylat Khamis” (ليلة خميس) by Mohammed Abdu. The practice history comes from an isolated demo profile. The setup package includes no books or songs.

### For coding assistants and contributors

[Codex](AGENTS.md) · [Claude Code](CLAUDE.md) · [PDF import and rhythm setup](docs/import.md) · [Map schema](schemas/collection.schema.json) · [Engineering and limitations](docs/engineering.md) · [Notices and credits](THIRD_PARTY.md)

<p align="center"><strong>Built for musicians. Open to everyone.</strong></p>
