# מכניקה אנליטית — 77303

גרסת עבודה של ספר לימוד אינטראקטיבי בעברית. האתר מבוסס על תשתית הקורס השכן במכניקה ויחסות פרטית. תוכנית הלימודים וקישור לסילבוס מתשע״ה נמצאים ב־[תוכנית העבודה](PLAN.md). הבחינות מקוריות לתרגול עצמי. מבנה הבחינה וחומרי העזר אינם הנחיות של האוניברסיטה.

## הפעלה

נדרשת גרסת Node.js ‏22.23.4 ומעלה. בהתקנה חדשה מריצים `npm ci`. להפעלה מקומית מריצים `npm run dev` ופותחים את הכתובת שמוצגת במסוף.

## עריכת התוכן

קובצי המקור בתיקייה `scripts`. כל שורת שיעור בקובץ `lessons.txt` מתאימה לפי הסדר לשאלה מושגית בקובץ `concepts.txt` ולפונקציית חישוב בקובץ `models.mjs`. ההרחבות לשיעורים נמצאות בתיקייה `sections`. קובץ הבחינות הוא `exams.txt`.

לאחר עריכה מריצים `node scripts/generate.mjs`. הפקודה כותבת מחדש את מפת הקורס, דף הנוסחאות וקובצי התוכן שנוצרו אוטומטית. עריכות ישירות בקבצים אלה יידרסו.

## בדיקות

```sh
npm run lint:content
npm test
npm run check
npm run build
node scripts/links.mjs
npm run e2e
```

בדיקת הדפדפן דורשת התקנת כרומיום של פליירייט. תוצר הבנייה הסטטי נמצא בתיקייה `dist`. התקדמות הלמידה נשמרת בדפדפן בלבד.

## מצב נוכחי

פרקים 0 ו־1 כוללים תשעה שיעורים מורחבים עם הדמיות, עשר שאלות לכל שיעור ואחד עשר תרגילי כתיבה בכל דף עבודה. מקורות השיעורים וסיכומי הפרקים נמצאים בתיקייה `scripts/sections`. הקבצים `foundations.txt`, `written.txt` ו־`problems.txt` בתיקייה `scripts` מכילים את המטרות ושאלות התרגול, בעיות הכתיבה העצמאיות ובעיות החזרה בהתאמה. תרגילים מדורגים נוספים נשמרים בקובץ `worked.yaml` ומונחים בקובץ `terms.txt`.

חלקי ההעמקה, התרגילים וההדמיות עובדו מתוך קורסי האחות. מ־`matap1lab` נלקחו יחידות על כלל השרשרת, פונקציות סתומות וקיצון עם אילוצים. מ־`advinfilab` עובדה יחידת הפונקציונלים. מ־`unimech` עובדו יחידות על מתנדים, קואורדינטות קוטביות, גלגול ומערכות מאולצות. כל התוכן והקוד הנחוצים לבנייה נמצאים במאגר הזה.

פרקים 2 עד 10 כוללים חמישים ושבעה שיעורים מורחבים. המקור לכל שיעור בתיקייה `scripts/mechanics` מחולק באמצעות שורות `@@` לפתיחה, פיתוח, ניסוי, הרחבה, תרגילים, שאלת חזרה, סיכום והנחיות לאיור הפתיחה. בתיקייה `scripts/sections` נמצאים היישומים המעמיקים וסיכומי הפרקים. הקבצים ששמם מתחיל ב־`lab-` כוללים את החקירות המודרכות, את הפיתוחים הנלווים ואת הדוגמאות הפתורות הנוספות.

בפרקים 4 עד 10 הקבצים `study-*.mdx` בתיקייה `scripts/sections` מחולקים לשלושה חלקים באמצעות `@@`. החלק הראשון כולל פתרון מודרך גלוי, השני מרחיב את ההסבר אחרי הגרף השני והשלישי מיישם את העיקרון אחרי המעבדה. הקובץ `scripts/study-problems.txt` מספק את התרגיל השנים עשר בכל אחד מדפי העבודה האלה.

החקירות בפרקים אלה נעזרות במעבדות ובתרגילים שעובדו מתוך `unimech` למכניקה, `emlab` לכוח לורנץ ו־`matap1lab` לאינטגרציה, לגבולות ולחתכי חרוט, וכן במעבדות ייעודיות שנבנו עבור פרק 6 (`QuadraticFormLab`, `GeneralizedEigenLab`, `NormalCoordLab`, `TriatomicLab`, `ParametricLab`, `AnharmonicLab`) פרק 7 (`RotationLab`, `AngularVelocityLab`, `EulerAnglesLab`, `InertiaTensorLab`, `EulerEquationsLab`, `FreeTopLab`, `HeavyTopLab`) פרק 8 (`LegendreLab`, `HoopHamiltonianLab`, `IntegratorLab`, `PhaseFlowLab`, `PoissonFlowLab`, `ObservableLab`) פרק 9 (`ScalingLab`, `SymplecticLab`, `GeneratingLab`, `GeneratorLab`, `LiouvilleLab`, `ActionAngleLab`) ופרק 10 (`PrincipalActionLab`, `WavefrontLab`, `SeparationLab`, `KeplerHJLab`, `ActionAreaLab`, `TorusLab`, `AdiabaticLab`). המודלים לגרפים הפותחים נמצאים בקובץ `src/physics/mechanics.ts`, מודלי התנודות הקטנות בפרק 6 נמצאים ב־`src/physics/smallosc2d.ts`, `src/physics/parametric.ts` ו־`src/physics/anharmonic.ts`, מודל הגוף הצפיד התלת־ממדי בפרק 7 נמצא ב־`src/physics/rigid3d.ts`, מודלי הפורמליזם ההמילטוניאני בפרק 8 נמצאים ב־`src/physics/hamiltonian.ts`, מודלי הטרנספורמציות הקנוניות בפרק 9 נמצאים ב־`src/physics/canonical.ts`, ומודלי פרק 10 נמצאים בקבצים `principal.ts`, `wavefront.ts`, `separation.ts`, `keplerhj.ts`, `actionarea.ts`, `torus.ts` ו־`adiabatic.ts` בתיקייה `src/physics`. חקירת חיבור המסלולים בשיעור 2.3 מבוססת על `src/physics/junction.ts`. מודל הגלאי בשיעור 5.6 נמצא בקובץ `src/physics/detector.ts`. בדקו כל שינוי במודל מול הבדיקות בתיקייה `tests/physics`.

כל השיעורים עדיין דורשים בדיקה אקדמית. בקורס גם מבחני פרק ושתי בחינות מסכמות.
