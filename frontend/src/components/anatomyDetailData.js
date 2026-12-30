const text = (en, fr, km) => ({ en, fr, km })

// Short, original educational summaries keyed to the structure catalog. The
// linked OpenStax sections provide the anatomy references for each entry.
const facts = {
  ankle: text('The ankle complex transfers load from the leg to the foot and permits foot flexion and side-to-side adjustment.', 'Le complexe de la cheville transmet la charge de la jambe au pied et permet la flexion et les ajustements latéraux du pied.', 'សន្លាក់កជើងបញ្ជូនទម្ងន់ពីជើងទៅប្រអប់ជើង និងអនុញ្ញាតឱ្យប្រអប់ជើងបត់ និងកែតម្រូវទៅចំហៀង។'),
  elbow: text('The elbow links the upper arm to the forearm and mainly bends and straightens the arm.', 'Le coude relie le bras à l’avant-bras et permet surtout de plier et de tendre le bras.', 'សន្លាក់កែងដៃភ្ជាប់ដៃលើទៅកំភួនដៃ ហើយអនុញ្ញាតឱ្យបត់ និងត្រង់ដៃជាចម្បង។'),
  hip: text('The hip is a weight-bearing ball-and-socket joint that moves the thigh in several directions.', 'La hanche est une articulation sphéroïde porteuse qui mobilise la cuisse dans plusieurs directions.', 'សន្លាក់ត្រគាកជាសន្លាក់បាល់ក្នុងរន្ធដែលទ្រទម្ងន់ និងអាចធ្វើឱ្យភ្លៅផ្លាស់ទីបានច្រើនទិស។'),
  knee: text('The knee supports body weight while allowing the lower leg to bend and straighten.', 'Le genou supporte le poids du corps et permet de plier et de tendre la jambe.', 'សន្លាក់ជង្គង់ទ្រទម្ងន់រាងកាយ និងអនុញ្ញាតឱ្យជើងក្រោមបត់ និងត្រង់។'),
  shoulder: text('The shoulder is a mobile ball-and-socket joint that positions the arm, with surrounding tissues helping stabilize it.', 'L’épaule est une articulation sphéroïde très mobile qui positionne le bras, stabilisée par les tissus environnants.', 'សន្លាក់ស្មាជាសន្លាក់បាល់ក្នុងរន្ធដែលអាចផ្លាស់ទីបានច្រើន និងដាក់ទីតាំងដៃ ដោយជាលិកាជុំវិញជួយរក្សាស្ថិរភាព។'),
  wrist: text('The wrist links the forearm and hand, coordinating wrist motion with the small bones of the hand.', 'Le poignet relie l’avant-bras à la main et coordonne les mouvements du poignet avec les petits os de la main.', 'សន្លាក់កដៃភ្ជាប់កំភួនដៃនិងដៃ ហើយសម្របចលនាកដៃជាមួយឆ្អឹងតូចៗក្នុងដៃ។'),
  abdominal_muscles: text('These muscles support and move the trunk, compress abdominal contents, and assist forced breathing.', 'Ces muscles soutiennent et mobilisent le tronc, compriment les viscères abdominaux et participent à l’expiration forcée.', 'សាច់ដុំទាំងនេះទ្រទ្រង់ និងធ្វើចលនាដងខ្លួន បង្រួមសរីរាង្គពោះ និងជួយដកដង្ហើមដោយកម្លាំង។'),
  back_muscles: text('Back muscle groups extend and rotate the trunk and help maintain posture and spinal stability.', 'Les groupes musculaires du dos étendent et font tourner le tronc, et contribuent à la posture et à la stabilité vertébrale.', 'ក្រុមសាច់ដុំខ្នងជួយពង្រីក និងបង្វិលដងខ្លួន ព្រមទាំងរក្សាឥរិយាបថ និងស្ថិរភាពឆ្អឹងខ្នង។'),
  calf: text('The calf muscles point the foot downward and help propel the body during walking, running, and jumping.', 'Les muscles du mollet orientent le pied vers le bas et propulsent le corps pendant la marche, la course et le saut.', 'សាច់ដុំកំភួនជើងជួយចង្អុលប្រអប់ជើងចុះក្រោម និងរុញរាងកាយពេលដើរ រត់ និងលោត។'),
  chest_muscles: text('The pectoral muscles move the upper arm toward and across the chest and contribute to shoulder rotation.', 'Les muscles pectoraux rapprochent le bras du thorax et le déplacent devant celui-ci, et participent à la rotation de l’épaule.', 'សាច់ដុំទ្រូងជួយទាញដៃលើមកជិត និងកាត់មុខទ្រូង ព្រមទាំងជួយបង្វិលស្មា។'),
  deltoid: text('The deltoid raises the arm away from the body and also assists shoulder flexion and extension.', 'Le deltoïde élève le bras à l’écart du corps et participe aussi à la flexion et à l’extension de l’épaule.', 'សាច់ដុំដេលតូអ៊ីតលើកដៃចេញពីរាងកាយ ហើយជួយបត់និងពង្រីកស្មាផងដែរ។'),
  diaphragm: text('The diaphragm is the main muscle of inspiration; its contraction enlarges the chest cavity and draws air into the lungs.', 'Le diaphragme est le principal muscle inspiratoire : sa contraction agrandit la cage thoracique et fait entrer l’air dans les poumons.', 'សាច់ដុំដ្យាក្រាមជាសាច់ដុំសំខាន់សម្រាប់ដកដង្ហើមចូល។ ពេលវាកន្ត្រាក់ ប្រហោងទ្រូងរីកធំ និងទាញខ្យល់ចូលសួត។'),
  foot_muscles: text('Intrinsic foot muscles support the arches and control toe movements during balance and push-off.', 'Les muscles intrinsèques du pied soutiennent les voûtes plantaires et contrôlent les orteils pendant l’équilibre et la propulsion.', 'សាច់ដុំខាងក្នុងប្រអប់ជើងទ្រទ្រង់បាតជើង និងគ្រប់គ្រងចលនាម្រាមជើងពេលរក្សាលំនឹង និងរុញខ្លួន។'),
  forearm_muscles: text('Forearm muscles move the wrist and fingers and rotate the forearm to position the hand.', 'Les muscles de l’avant-bras mobilisent le poignet et les doigts et font tourner l’avant-bras pour positionner la main.', 'សាច់ដុំកំភួនដៃធ្វើចលនាកដៃនិងម្រាមដៃ ហើយបង្វិលកំភួនដៃដើម្បីដាក់ទីតាំងដៃ។'),
  gluteal: text('The gluteal muscles extend and rotate the hip and help stabilize the pelvis during standing and gait.', 'Les muscles fessiers étendent et font tourner la hanche et stabilisent le bassin pendant la station debout et la marche.', 'សាច់ដុំគូទពង្រីក និងបង្វិលត្រគាក ហើយជួយរក្សាលំនឹងអាងត្រគាកពេលឈរ និងដើរ។'),
  hamstrings: text('The hamstrings extend the hip and flex the knee, contributing to walking and running.', 'Les ischio-jambiers étendent la hanche et fléchissent le genou, notamment pendant la marche et la course.', 'សាច់ដុំខាងក្រោយភ្លៅពង្រីកត្រគាក និងបត់ជង្គង់ ហើយចូលរួមក្នុងការដើរ និងរត់។'),
  hand_muscles: text('Intrinsic hand muscles coordinate precise finger movements, grip, and opposition of the thumb.', 'Les muscles intrinsèques de la main coordonnent les mouvements précis des doigts, la prise et l’opposition du pouce.', 'សាច់ដុំខាងក្នុងដៃសម្របចលនាច្បាស់លាស់របស់ម្រាមដៃ ការកាន់ និងការប្រឆាំងរបស់មេដៃ។'),
  iliopsoas: text('The iliopsoas is a major hip flexor that lifts the thigh and helps stabilize the trunk and hip.', 'L’ilio-psoas est un puissant fléchisseur de hanche qui lève la cuisse et aide à stabiliser le tronc et la hanche.', 'សាច់ដុំអ៊ីលីយ៉ូបសូអាសជាសាច់ដុំសំខាន់សម្រាប់បត់ត្រគាក លើកភ្លៅ និងជួយរក្សាលំនឹងដងខ្លួននិងត្រគាក។'),
  adductors: text('The thigh adductors draw the leg toward the body’s midline and help control hip movement.', 'Les adducteurs de la cuisse rapprochent la jambe de l’axe médian du corps et contrôlent les mouvements de hanche.', 'សាច់ដុំទាញភ្លៅចូលជួយទាញជើងមកកាន់ខ្សែកណ្ដាលរាងកាយ និងគ្រប់គ្រងចលនាត្រគាក។'),
  intercostals: text('Intercostal muscles between the ribs move and stabilize the rib cage during breathing.', 'Les muscles intercostaux entre les côtes mobilisent et stabilisent la cage thoracique pendant la respiration.', 'សាច់ដុំចន្លោះឆ្អឹងជំនីធ្វើចលនា និងរក្សាស្ថិរភាពទ្រូងពេលដកដង្ហើម។'),
  neck_muscles: text('Neck muscles position and stabilize the head and assist movements of the cervical spine.', 'Les muscles du cou positionnent et stabilisent la tête et participent aux mouvements du rachis cervical.', 'សាច់ដុំកដាក់ទីតាំង និងរក្សាលំនឹងក្បាល ព្រមទាំងជួយចលនាឆ្អឹងខ្នងក។'),
  pelvic_floor: text('The pelvic floor supports pelvic organs and contributes to continence and coordinated pressure control.', 'Le plancher pelvien soutient les organes du bassin et participe à la continence et au contrôle coordonné des pressions.', 'បាតអាងត្រគាកទ្រទ្រង់សរីរាង្គក្នុងអាងត្រគាក និងជួយគ្រប់គ្រងការបន្ទោរបង់ និងសម្ពាធ។'),
  quadriceps: text('The quadriceps extend the knee; they are important for standing, walking, and rising from a seated position.', 'Le quadriceps étend le genou et intervient pour se tenir debout, marcher et se relever d’une chaise.', 'សាច់ដុំក្វាដ្រីសេបពង្រីកជង្គង់ និងសំខាន់សម្រាប់ឈរ ដើរ និងក្រោកពីកៅអី។'),
  rotator_cuff: text('The rotator cuff muscles stabilize the shoulder joint and help rotate and raise the arm.', 'Les muscles de la coiffe des rotateurs stabilisent l’épaule et participent à la rotation et à l’élévation du bras.', 'សាច់ដុំកងបង្វិលស្មារក្សាស្ថិរភាពសន្លាក់ស្មា និងជួយបង្វិលនិងលើកដៃ។'),
  shin_muscles: text('Muscles at the front of the lower leg lift the foot and toes and help control foot placement.', 'Les muscles situés à l’avant de la jambe relèvent le pied et les orteils et contrôlent la pose du pied.', 'សាច់ដុំនៅខាងមុខជើងក្រោមលើកប្រអប់ជើងនិងម្រាមជើង និងជួយគ្រប់គ្រងការដាក់ជើង។'),
  shoulder_muscles: text('Shoulder-girdle muscles position the scapula and clavicle to provide a stable base for arm movement.', 'Les muscles de la ceinture scapulaire positionnent la scapula et la clavicule afin de stabiliser les mouvements du bras.', 'សាច់ដុំខ្សែក្រវាត់ស្មាដាក់ទីតាំងឆ្អឹងស្មានិងឆ្អឹងកអាវ ដើម្បីផ្តល់មូលដ្ឋានស្ថិរភាពសម្រាប់ចលនាដៃ។'),
  trapezius: text('The trapezius moves and stabilizes the shoulder blade and assists extension and rotation of the neck.', 'Le trapèze mobilise et stabilise la scapula et participe à l’extension et à la rotation du cou.', 'សាច់ដុំត្រាប៉េសជួយធ្វើចលនា និងរក្សាស្ថិរភាពឆ្អឹងស្មា ព្រមទាំងជួយពង្រីកនិងបង្វិលក។'),
  upper_arm_muscles: text('Upper-arm muscles flex and extend the elbow and contribute to movement at the shoulder.', 'Les muscles du bras fléchissent et étendent le coude et participent aux mouvements de l’épaule.', 'សាច់ដុំដៃលើបត់និងពង្រីកកែងដៃ ព្រមទាំងចូលរួមក្នុងចលនាស្មា។'),
  cranial_nerves: text('Cranial nerves carry sensory and motor signals between the brain and structures of the head and neck.', 'Les nerfs crâniens transportent les signaux sensitifs et moteurs entre le cerveau et les structures de la tête et du cou.', 'សរសៃប្រសាទខួរក្បាលបញ្ជូនសញ្ញាអារម្មណ៍និងចលនារវាងខួរក្បាល និងរចនាសម្ព័ន្ធក្បាលនិងក។'),
  spinal_cord: text('The spinal cord carries signals between the brain and body and integrates many rapid reflex responses.', 'La moelle épinière transmet les signaux entre le cerveau et le corps et intègre de nombreux réflexes rapides.', 'ខួរឆ្អឹងខ្នងបញ្ជូនសញ្ញារវាងខួរក្បាលនិងរាងកាយ និងសម្របសម្រួលប្រតិកម្មឆ្លុះរហ័សជាច្រើន។'),
  adrenal: text('The adrenal glands release hormones involved in stress responses, blood pressure, metabolism, and salt balance.', 'Les glandes surrénales sécrètent des hormones impliquées dans le stress, la pression artérielle, le métabolisme et l’équilibre salin.', 'ក្រពេញលើតម្រងនោមបញ្ចេញអ័រម៉ូនដែលចូលរួមក្នុងការឆ្លើយតបនឹងស្ត្រេស សម្ពាធឈាម មេតាបូលីស និងតុល្យភាពអំបិល។'),
  appendix: text('The appendix is a small pouch connected to the large intestine and contains immune-associated lymphoid tissue.', 'L’appendice est une petite poche reliée au gros intestin qui contient du tissu lymphoïde associé à l’immunité.', 'ខ្នែងពោះវៀនជាថង់តូចភ្ជាប់នឹងពោះវៀនធំ និងមានជាលិកាឡាំហ្វាទិចដែលពាក់ព័ន្ធនឹងភាពស៊ាំ។'),
  brain: text('The brain integrates sensory information and supports thought, memory, emotion, movement, and regulation of body functions.', 'Le cerveau intègre les informations sensorielles et participe à la pensée, la mémoire, les émotions, le mouvement et la régulation du corps.', 'ខួរក្បាលបញ្ចូលព័ត៌មានអារម្មណ៍ និងគាំទ្រការគិត ការចងចាំ អារម្មណ៍ ចលនា និងការគ្រប់គ្រងមុខងាររាងកាយ។'),
  brainstem: text('The brainstem connects the brain with the spinal cord and contains centers involved in breathing, circulation, and alertness.', 'Le tronc cérébral relie le cerveau à la moelle épinière et contient des centres liés à la respiration, la circulation et l’éveil.', 'ដើមខួរក្បាលភ្ជាប់ខួរក្បាលទៅខួរឆ្អឹងខ្នង និងមានមជ្ឈមណ្ឌលពាក់ព័ន្ធនឹងដង្ហើម ចរន្តឈាម និងការភ្ញាក់ដឹងខ្លួន។'),
  breast: text('Breast tissue contains mammary glands; during lactation these glands produce and deliver milk through ducts.', 'Le tissu mammaire contient des glandes mammaires qui produisent et acheminent le lait par des canaux pendant l’allaitement.', 'ជាលិកាសុដន់មានក្រពេញទឹកដោះ ដែលផលិតនិងបញ្ជូនទឹកដោះតាមបំពង់ក្នុងអំឡុងពេលបំបៅដោះ។'),
  bronchi: text('The bronchi branch from the trachea and conduct air into the right and left lungs.', 'Les bronches partent de la trachée et conduisent l’air vers les poumons droit et gauche.', 'ទងសួតបែកចេញពីបំពង់ខ្យល់ និងនាំខ្យល់ចូលសួតខាងស្តាំនិងខាងឆ្វេង។'),
  cerebellum: text('The cerebellum helps coordinate movement, balance, posture, and motor learning.', 'Le cervelet contribue à coordonner les mouvements, l’équilibre, la posture et l’apprentissage moteur.', 'ខួរក្បាលតូចជួយសម្របសម្រួលចលនា លំនឹង ឥរិយាបថ និងការរៀនចលនា។'),
  esophagus: text('The esophagus moves swallowed food and liquid from the pharynx to the stomach by coordinated muscular contractions.', 'L’œsophage transporte les aliments et les liquides du pharynx à l’estomac grâce à des contractions musculaires coordonnées.', 'បំពង់អាហារបញ្ជូនអាហារនិងទឹកពីបំពង់កទៅក្រពះ ដោយការកន្ត្រាក់សាច់ដុំសម្របសម្រួល។'),
  eye: text('The eye focuses light onto the retina, where sensory cells begin signals used for vision.', 'L’œil focalise la lumière sur la rétine, où les cellules sensorielles amorcent les signaux de la vision.', 'ភ្នែកផ្តោតពន្លឺលើរីទីណា ដែលកោសិកាអារម្មណ៍ចាប់ផ្តើមបង្កើតសញ្ញាសម្រាប់ការមើលឃើញ។'),
  fallopian_tubes: text('The uterine tubes transport an oocyte toward the uterus; fertilization commonly occurs within a tube.', 'Les trompes utérines transportent l’ovocyte vers l’utérus ; la fécondation se produit souvent dans une trompe.', 'បំពង់ស្បូនបញ្ជូនកោសិកាស៊ុតទៅស្បូន ហើយការបង្កកំណើតជាញឹកញាប់កើតឡើងក្នុងបំពង់នេះ។'),
  gallbladder: text('The gallbladder stores and concentrates bile, then releases it through ducts into the small intestine.', 'La vésicule biliaire stocke et concentre la bile, puis la libère par les voies biliaires dans l’intestin grêle.', 'ថង់ទឹកប្រមាត់ស្តុកនិងធ្វើឱ្យទឹកប្រមាត់កាន់តែខាប់ រួចបញ្ចេញតាមបំពង់ទៅពោះវៀនតូច។'),
  heart: text('The heart is a muscular pump that drives blood through the pulmonary and systemic circulations.', 'Le cœur est une pompe musculaire qui propulse le sang dans les circulations pulmonaire et systémique.', 'បេះដូងជាស្នប់សាច់ដុំដែលបញ្ជូនឈាមតាមចរន្តឈាមសួត និងចរន្តឈាមទូទាំងរាងកាយ។'),
  kidney: text('Each kidney filters blood, adjusts water and solute balance, and forms urine for excretion.', 'Chaque rein filtre le sang, ajuste l’équilibre hydrique et ionique, et forme l’urine à éliminer.', 'តម្រងនោមនីមួយៗច្រោះឈាម កែសម្រួលតុល្យភាពទឹកនិងសារធាតុរំលាយ ហើយបង្កើតទឹកនោមសម្រាប់បញ្ចេញ។'),
  colon: text('The colon absorbs water and electrolytes from intestinal contents and compacts material into feces.', 'Le côlon absorbe l’eau et les électrolytes du contenu intestinal et compacte les matières en selles.', 'ពោះវៀនធំស្រូបទឹកនិងអេឡិចត្រូលីតពីមាតិកាពោះវៀន ហើយបង្រួមវាទៅជាលាមក។'),
  larynx: text('The larynx connects the pharynx to the trachea, protects the lower airway during swallowing, and houses the vocal folds.', 'Le larynx relie le pharynx à la trachée, protège les voies aériennes pendant la déglutition et contient les plis vocaux.', 'បំពង់កសំឡេងភ្ជាប់បំពង់កទៅបំពង់ខ្យល់ ការពារផ្លូវដង្ហើមពេលលេប និងផ្ទុកខ្សែសំឡេង។'),
  liver: text('The liver processes absorbed nutrients, produces bile, and performs many metabolic and detoxification functions.', 'Le foie transforme les nutriments absorbés, produit la bile et assure de nombreuses fonctions métaboliques et de détoxification.', 'ថ្លើមកែច្នៃសារធាតុចិញ្ចឹមដែលស្រូបបាន ផលិតទឹកប្រមាត់ និងបំពេញមុខងារមេតាបូលីសនិងបន្សាបជាច្រើន។'),
  lung: text('The lungs contain branching airways and alveoli where oxygen and carbon dioxide are exchanged with the blood.', 'Les poumons contiennent des voies aériennes ramifiées et des alvéoles où s’échangent l’oxygène et le dioxyde de carbone avec le sang.', 'សួតមានផ្លូវខ្យល់បែកសាខា និងថង់ខ្យល់ដែលផ្លាស់ប្តូរអុកស៊ីសែននិងកាបូនឌីអុកស៊ីតជាមួយឈាម។'),
  reproductive: text('The male reproductive organs produce sperm and reproductive hormones and provide pathways for sperm transport.', 'Les organes reproducteurs masculins produisent les spermatozoïdes et des hormones, et assurent leur transport.', 'សរីរាង្គបន្តពូជបុរសផលិតមេជីវិតឈ្មោលនិងអ័រម៉ូនបន្តពូជ ហើយផ្តល់ផ្លូវសម្រាប់ការបញ្ជូនមេជីវិតឈ្មោល។'),
  ovary: text('The ovaries contain developing oocytes and produce hormones including estrogen and progesterone.', 'Les ovaires contiennent des ovocytes en développement et produisent notamment des œstrogènes et de la progestérone.', 'អូវែមានកោសិកាស៊ុតកំពុងអភិវឌ្ឍ និងផលិតអ័រម៉ូនដូចជា អេស្ត្រូសែននិងប្រូហ្សេស្តេរ៉ូន។'),
  pancreas: text('The pancreas releases digestive enzymes into the intestine and hormones such as insulin into the blood.', 'Le pancréas libère des enzymes digestives dans l’intestin et des hormones comme l’insuline dans le sang.', 'លំពែងបញ្ចេញអង់ស៊ីមរំលាយអាហារទៅពោះវៀន និងអ័រម៉ូនដូចជាអាំងស៊ុយលីនទៅក្នុងឈាម។'),
  pharynx: text('The pharynx is a shared passage for air and swallowed material, connecting the nasal and oral regions with the larynx and esophagus.', 'Le pharynx est un passage commun à l’air et aux aliments, reliant les régions nasale et orale au larynx et à l’œsophage.', 'បំពង់កជាផ្លូវរួមសម្រាប់ខ្យល់និងអាហារ ភ្ជាប់តំបន់ច្រមុះនិងមាត់ទៅបំពង់កសំឡេងនិងបំពង់អាហារ។'),
  pituitary: text('The pituitary releases hormones that regulate several endocrine glands and other body functions.', 'L’hypophyse sécrète des hormones qui régulent plusieurs glandes endocrines et d’autres fonctions corporelles.', 'ក្រពេញភីតូអ៊ីតបញ្ចេញអ័រម៉ូនដែលគ្រប់គ្រងក្រពេញអង់ដូគ្រីនជាច្រើន និងមុខងាររាងកាយផ្សេងទៀត។'),
  prostate: text('The prostate surrounds the proximal urethra and adds fluid to semen during ejaculation.', 'La prostate entoure la partie proximale de l’urètre et ajoute un liquide au sperme lors de l’éjaculation.', 'ក្រពេញប្រូស្តាតព័ទ្ធជុំវិញផ្នែកដើមនៃបង្ហួរនោម និងបន្ថែមសារធាតុរាវទៅទឹកកាមពេលបញ្ចេញ។'),
  salivary_glands: text('Salivary glands release saliva, which lubricates food and begins chemical digestion in the mouth.', 'Les glandes salivaires sécrètent la salive, qui lubrifie les aliments et commence leur digestion chimique dans la bouche.', 'ក្រពេញទឹកមាត់បញ្ចេញទឹកមាត់ ដែលធ្វើឱ្យអាហាររអិល និងចាប់ផ្តើមការរំលាយគីមីក្នុងមាត់។'),
  small_intestine: text('The small intestine completes much of chemical digestion and absorbs most nutrients into blood or lymph.', 'L’intestin grêle achève une grande partie de la digestion chimique et absorbe la plupart des nutriments dans le sang ou la lymphe.', 'ពោះវៀនតូចបញ្ចប់ការរំលាយគីមីជាច្រើន និងស្រូបសារធាតុចិញ្ចឹមភាគច្រើនចូលឈាមឬឡាំហ្វា។'),
  spleen: text('The spleen filters blood, removes aged blood cells, and supports immune responses.', 'La rate filtre le sang, élimine les cellules sanguines âgées et participe aux réponses immunitaires.', 'អណ្តើកច្រោះឈាម កម្ចាត់កោសិកាឈាមចាស់ និងគាំទ្រការឆ្លើយតបភាពស៊ាំ។'),
  stomach: text('The stomach stores and mixes food with acid and enzymes before releasing it gradually into the small intestine.', 'L’estomac stocke et mélange les aliments avec l’acide et les enzymes, puis les libère progressivement dans l’intestin grêle.', 'ក្រពះស្តុកនិងលាយអាហារជាមួយអាស៊ីតនិងអង់ស៊ីម រួចបញ្ចេញបន្តិចម្តងៗទៅពោះវៀនតូច។'),
  thymus: text('The thymus supports the development and selection of T lymphocytes, especially early in life.', 'Le thymus participe au développement et à la sélection des lymphocytes T, surtout au début de la vie.', 'ក្រពេញទីមុសជួយអភិវឌ្ឍន៍ និងជ្រើសរើសកោសិកាឡាំហ្វូស៊ីត T ជាពិសេសនៅដំណាក់កាលដំបូងនៃជីវិត។'),
  tongue: text('The tongue moves food during chewing and swallowing and contributes to taste and speech.', 'La langue déplace les aliments pendant la mastication et la déglutition, et participe au goût et à la parole.', 'អណ្តាតផ្លាស់ទីអាហារពេលទំពារ និងលេប ហើយចូលរួមក្នុងការទទួលរសជាតិនិងការនិយាយ។'),
  trachea: text('The trachea conducts air between the larynx and bronchi; cartilage helps keep its airway open.', 'La trachée conduit l’air entre le larynx et les bronches ; son cartilage aide à maintenir la voie ouverte.', 'បំពង់ខ្យល់នាំខ្យល់រវាងបំពង់កសំឡេងនិងទងសួត ហើយឆ្អឹងខ្ចីជួយរក្សាផ្លូវខ្យល់ឱ្យបើក។'),
  ureter: text('A ureter carries urine from a kidney to the urinary bladder through coordinated smooth-muscle contractions.', 'Chaque uretère conduit l’urine du rein à la vessie grâce à des contractions coordonnées du muscle lisse.', 'បំពង់នោមនីមួយៗបញ្ជូនទឹកនោមពីតម្រងនោមទៅប្លោកនោម ដោយការកន្ត្រាក់សាច់ដុំរលោងសម្របសម្រួល។'),
  bladder: text('The urinary bladder stores urine and releases it through the urethra during urination.', 'La vessie stocke l’urine et la libère par l’urètre pendant la miction.', 'ប្លោកនោមស្តុកទឹកនោម ហើយបញ្ចេញវាតាមបង្ហួរនោមពេលនោម។'),
  uterus: text('The uterus is a muscular organ where implantation may occur and where pregnancy develops.', 'L’utérus est un organe musculaire où peut avoir lieu l’implantation et où se développe la grossesse.', 'ស្បូនជាសរីរាង្គសាច់ដុំដែលអាចមានការដាក់ភ្ជាប់អំប្រ៊ីយ៉ុង និងជាកន្លែងអភិវឌ្ឍន៍គភ៌។'),
  vagina: text('The vagina connects the cervix with the exterior and functions in menstrual flow, sexual intercourse, and childbirth.', 'Le vagin relie le col de l’utérus à l’extérieur et intervient dans l’écoulement menstruel, les rapports sexuels et l’accouchement.', 'ទ្វារមាសភ្ជាប់មាត់ស្បូនទៅខាងក្រៅ និងចូលរួមក្នុងការហូរឈាមរដូវ ការរួមភេទ និងការសម្រាលកូន។'),
  spine_cervical: text('The cervical vertebrae support the head, permit neck movement, and protect the upper spinal cord.', 'Les vertèbres cervicales soutiennent la tête, permettent les mouvements du cou et protègent la partie supérieure de la moelle.', 'ឆ្អឹងកងកទ្រទ្រង់ក្បាល អនុញ្ញាតចលនាក និងការពារផ្នែកខាងលើនៃខួរឆ្អឹងខ្នង។'),
  clavicle: text('The clavicle acts as a strut between the sternum and scapula, helping position the shoulder.', 'La clavicule sert d’entretoise entre le sternum et la scapula et aide à positionner l’épaule.', 'ឆ្អឹងកអាវធ្វើជាគ្រោងភ្ជាប់រវាងឆ្អឹងទ្រូងនិងឆ្អឹងស្មា ហើយជួយដាក់ទីតាំងស្មា។'),
  foot: text('The foot bones bear and distribute load and form arches that support balance and movement.', 'Les os du pied supportent et répartissent les charges et forment des voûtes utiles à l’équilibre et au mouvement.', 'ឆ្អឹងប្រអប់ជើងទ្រនិងចែកចាយទម្ងន់ ហើយបង្កើតបាតជើងកោងដែលជួយលំនឹងនិងចលនា។'),
  forearm: text('The radius and ulna support the forearm and work together to rotate the hand and transmit forces.', 'Le radius et l’ulna soutiennent l’avant-bras et coopèrent pour faire tourner la main et transmettre les forces.', 'ឆ្អឹងកាំនិងឆ្អឹងអ៊ុលណាទ្រទ្រង់កំភួនដៃ និងធ្វើការជាមួយគ្នាដើម្បីបង្វិលដៃនិងបញ្ជូនកម្លាំង។'),
  hand: text('The hand bones provide a framework for the wrist and fingers, supporting grip and precise manipulation.', 'Les os de la main forment l’armature du poignet et des doigts, utile à la prise et aux gestes précis.', 'ឆ្អឹងដៃបង្កើតគ្រោងសម្រាប់កដៃនិងម្រាមដៃ ដើម្បីទ្រទ្រង់ការកាន់និងចលនាច្បាស់លាស់។'),
  mandible: text('The mandible is the movable lower jaw; it supports the lower teeth and moves during chewing and speech.', 'La mandibule est la mâchoire inférieure mobile ; elle porte les dents inférieures et bouge pendant la mastication et la parole.', 'ឆ្អឹងថ្គាមក្រោមជាឆ្អឹងថ្គាមដែលអាចផ្លាស់ទីបាន ទ្រទ្រង់ធ្មេញក្រោម និងធ្វើចលនាពេលទំពារនិងនិយាយ។'),
  patella: text('The patella protects the front of the knee and improves the leverage of the quadriceps tendon.', 'La patella protège l’avant du genou et améliore le bras de levier du tendon du quadriceps.', 'ឆ្អឹងក្បាលជង្គង់ការពារផ្នែកខាងមុខជង្គង់ និងបង្កើនអានុភាពដងថ្លឹងរបស់សរសៃពួរក្វាដ្រីសេប។'),
  spine_lumbar: text('The lumbar vertebrae bear substantial trunk load, allow lower-back movement, and protect spinal nerves.', 'Les vertèbres lombaires supportent une grande partie de la charge du tronc, mobilisent le bas du dos et protègent les nerfs spinaux.', 'ឆ្អឹងកងចង្កេះទ្រទម្ងន់ដងខ្លួនច្រើន អនុញ្ញាតចលនាខ្នងក្រោម និងការពារសរសៃប្រសាទឆ្អឹងខ្នង។'),
  pelvis: text('The pelvis transfers trunk weight to the lower limbs and protects pelvic organs.', 'Le bassin transmet le poids du tronc aux membres inférieurs et protège les organes pelviens.', 'អាងត្រគាកបញ្ជូនទម្ងន់ដងខ្លួនទៅជើង និងការពារសរីរាង្គក្នុងអាងត្រគាក។'),
  ribs: text('The ribs protect organs in the chest and move with the thoracic muscles during breathing.', 'Les côtes protègent les organes thoraciques et bougent avec les muscles du thorax pendant la respiration.', 'ឆ្អឹងជំនីការពារសរីរាង្គក្នុងទ្រូង និងផ្លាស់ទីជាមួយសាច់ដុំទ្រូងពេលដកដង្ហើម។'),
  lower_leg: text('The tibia and fibula support the lower leg and contribute to the knee and ankle joints.', 'Le tibia et la fibula soutiennent la jambe et participent aux articulations du genou et de la cheville.', 'ឆ្អឹងកំភួនជើងធំនិងស្តើងទ្រទ្រង់ជើងក្រោម និងចូលរួមបង្កើតសន្លាក់ជង្គង់និងកជើង។'),
  scapula: text('The scapula provides broad muscle attachment and moves against the thorax to position the shoulder.', 'La scapula offre de nombreuses insertions musculaires et glisse sur le thorax pour positionner l’épaule.', 'ឆ្អឹងស្មាផ្តល់កន្លែងភ្ជាប់សាច់ដុំជាច្រើន និងផ្លាស់ទីលើទ្រូងដើម្បីដាក់ទីតាំងស្មា។'),
  skull: text('The skull protects the brain and supports the structures of the face and special senses.', 'Le crâne protège le cerveau et soutient les structures du visage et des organes sensoriels.', 'លលាដ៍ក្បាលការពារខួរក្បាល និងទ្រទ្រង់រចនាសម្ព័ន្ធមុខនិងអង្គងារអារម្មណ៍។'),
  sternum: text('The sternum anchors several ribs and helps protect structures in the chest.', 'Le sternum relie plusieurs côtes et contribue à protéger les structures thoraciques.', 'ឆ្អឹងទ្រូងភ្ជាប់ឆ្អឹងជំនីជាច្រើន និងជួយការពាររចនាសម្ព័ន្ធក្នុងទ្រូង។'),
  teeth: text('Teeth cut and grind food; their supporting tissues anchor them in the jaws.', 'Les dents coupent et broient les aliments ; leurs tissus de soutien les ancrent dans les mâchoires.', 'ធ្មេញកាត់និងកិនអាហារ ហើយជាលិកាទ្រទ្រង់ជួយភ្ជាប់ធ្មេញក្នុងឆ្អឹងថ្គាម។'),
  femur: text('The femur is the thigh’s major weight-bearing bone and acts as a lever during hip and knee movement.', 'Le fémur est le principal os porteur de la cuisse et sert de levier lors des mouvements de hanche et de genou.', 'ឆ្អឹងភ្លៅជាឆ្អឹងសំខាន់សម្រាប់ទ្រទម្ងន់ និងធ្វើជាដងថ្លឹងពេលត្រគាកនិងជង្គង់ធ្វើចលនា។'),
  spine_thoracic: text('The thoracic vertebrae articulate with the ribs, support the upper trunk, and protect the spinal cord.', 'Les vertèbres thoraciques s’articulent avec les côtes, soutiennent le haut du tronc et protègent la moelle épinière.', 'ឆ្អឹងកងទ្រូងភ្ជាប់ជាមួយឆ្អឹងជំនី ទ្រទ្រង់ដងខ្លួនខាងលើ និងការពារខួរឆ្អឹងខ្នង។'),
  humerus: text('The humerus is the upper-arm bone, connecting the shoulder and elbow and transmitting forces between them.', 'L’humérus est l’os du bras qui relie l’épaule au coude et transmet les forces entre ces articulations.', 'ឆ្អឹងដៃលើភ្ជាប់ស្មានិងកែងដៃ ហើយបញ្ជូនកម្លាំងរវាងសន្លាក់ទាំងពីរ។'),
  skin: text('The skin forms a protective barrier, helps regulate body temperature, and contains sensory receptors.', 'La peau forme une barrière protectrice, participe à la régulation thermique et contient des récepteurs sensoriels.', 'ស្បែកបង្កើតរបាំងការពារ ជួយគ្រប់គ្រងសីតុណ្ហភាពរាងកាយ និងមានឧបករណ៍ទទួលអារម្មណ៍។'),
  aorta: text('The aorta carries oxygenated blood from the left ventricle and distributes it to systemic arteries.', 'L’aorte transporte le sang oxygéné depuis le ventricule gauche et le distribue aux artères systémiques.', 'សរសៃឈាមអាកទែអ័រតានាំឈាមមានអុកស៊ីសែនចេញពីបន្ទប់ក្រោមឆ្វេង និងចែកចាយទៅសរសៃអាកទែទូទាំងរាងកាយ។'),
  arteries_abdomen: text('Abdominal arteries deliver oxygenated blood to the abdominal wall and organs.', 'Les artères abdominales apportent du sang oxygéné à la paroi et aux organes de l’abdomen.', 'សរសៃអាកទែពោះនាំឈាមមានអុកស៊ីសែនទៅជញ្ជាំងពោះនិងសរីរាង្គក្នុងពោះ។'),
  arteries_thorax: text('Thoracic arteries deliver oxygenated blood to the chest wall and thoracic structures.', 'Les artères thoraciques apportent du sang oxygéné à la paroi thoracique et aux structures du thorax.', 'សរសៃអាកទែទ្រូងនាំឈាមមានអុកស៊ីសែនទៅជញ្ជាំងទ្រូងនិងរចនាសម្ព័ន្ធក្នុងទ្រូង។'),
  arteries_head: text('Arteries of the head and neck supply the brain, face, and cervical tissues.', 'Les artères de la tête et du cou irriguent le cerveau, le visage et les tissus cervicaux.', 'សរសៃអាកទែក្បាលនិងកផ្គត់ផ្គង់ឈាមដល់ខួរក្បាល មុខ និងជាលិកាក។'),
  arteries_arm: text('Upper-limb arteries carry blood from the central circulation toward the shoulder, arm, forearm, and hand.', 'Les artères du membre supérieur acheminent le sang vers l’épaule, le bras, l’avant-bras et la main.', 'សរសៃអាកទែដៃនាំឈាមពីចរន្តកណ្ដាលទៅស្មា ដៃលើ កំភួនដៃ និងដៃ។'),
  arteries_leg: text('Lower-limb arteries carry blood toward the thigh, lower leg, and foot.', 'Les artères du membre inférieur acheminent le sang vers la cuisse, la jambe et le pied.', 'សរសៃអាកទែជើងនាំឈាមទៅភ្លៅ ជើងក្រោម និងប្រអប់ជើង។'),
  arteries_pelvis: text('Pelvic arteries supply the pelvic wall and organs and connect with vessels of the lower limbs.', 'Les artères pelviennes irriguent la paroi et les organes du bassin et rejoignent les vaisseaux des membres inférieurs.', 'សរសៃអាកទែអាងត្រគាកផ្គត់ផ្គង់ជញ្ជាំងនិងសរីរាង្គក្នុងអាងត្រគាក ហើយភ្ជាប់ទៅសរសៃឈាមជើង។'),
  carotid: text('The carotid arteries carry blood toward the head and are major routes supplying the brain and face.', 'Les artères carotides conduisent le sang vers la tête et constituent des voies majeures pour le cerveau et le visage.', 'សរសៃអាកទែការ៉ូទីតនាំឈាមទៅក្បាល និងជាផ្លូវសំខាន់ផ្គត់ផ្គង់ខួរក្បាលនិងមុខ។'),
  coronary_arteries: text('Coronary arteries branch from the aorta and supply the myocardium with oxygenated blood.', 'Les artères coronaires naissent de l’aorte et apportent du sang oxygéné au myocarde.', 'សរសៃអាកទែបេះដូងបែកចេញពីអ័រតា និងផ្គត់ផ្គង់ឈាមមានអុកស៊ីសែនដល់សាច់ដុំបេះដូង។'),
  vena_cava_inferior: text('The inferior vena cava returns blood from below the diaphragm to the right atrium.', 'La veine cave inférieure ramène au cœur le sang provenant des régions situées sous le diaphragme.', 'សរសៃវ៉ែនកាវ៉ាក្រោមបញ្ជូនឈាមពីតំបន់ក្រោមដ្យាក្រាមត្រឡប់ទៅបេះដូងខាងស្តាំ។'),
  pulmonary_vessels: text('Pulmonary vessels carry blood between the heart and lungs for oxygen uptake and carbon-dioxide release.', 'Les vaisseaux pulmonaires transportent le sang entre le cœur et les poumons pour les échanges gazeux.', 'សរសៃឈាមសួតបញ្ជូនឈាមរវាងបេះដូងនិងសួត ដើម្បីទទួលអុកស៊ីសែន និងបញ្ចេញកាបូនឌីអុកស៊ីត។'),
  vena_cava_superior: text('The superior vena cava returns blood from the head, neck, upper limbs, and chest to the right atrium.', 'La veine cave supérieure ramène à l’oreillette droite le sang de la tête, du cou, des membres supérieurs et du thorax.', 'សរសៃវ៉ែនកាវ៉ាលើបញ្ជូនឈាមពីក្បាល ក ដៃលើ និងទ្រូង ត្រឡប់ទៅបេះដូងខាងស្តាំ។'),
  veins_abdomen: text('Abdominal veins drain blood from abdominal tissues and organs toward larger veins and the heart.', 'Les veines abdominales drainent le sang des tissus et organes abdominaux vers les grosses veines et le cœur.', 'សរសៃវ៉ែនពោះបង្ហូរឈាមពីជាលិកានិងសរីរាង្គពោះទៅសរសៃវ៉ែនធំ និងបេះដូង។'),
  veins_thorax: text('Thoracic veins return blood from the chest wall and thoracic structures to the central circulation.', 'Les veines thoraciques ramènent le sang de la paroi et des structures thoraciques vers la circulation centrale.', 'សរសៃវ៉ែនទ្រូងបញ្ជូនឈាមពីជញ្ជាំងនិងរចនាសម្ព័ន្ធក្នុងទ្រូងត្រឡប់ទៅចរន្តកណ្ដាល។'),
  veins_arm: text('Upper-limb veins return blood from the hand, forearm, and arm toward the chest and heart.', 'Les veines du membre supérieur ramènent le sang de la main, de l’avant-bras et du bras vers le cœur.', 'សរសៃវ៉ែនដៃបញ្ជូនឈាមពីដៃ កំភួនដៃ និងដៃលើត្រឡប់ទៅទ្រូងនិងបេះដូង។'),
  veins_leg: text('Lower-limb veins return blood from the foot and leg toward the heart; valves help limit backflow in many veins.', 'Les veines du membre inférieur ramènent le sang du pied et de la jambe vers le cœur ; leurs valvules limitent souvent le reflux.', 'សរសៃវ៉ែនជើងបញ្ជូនឈាមពីប្រអប់ជើងនិងជើងត្រឡប់ទៅបេះដូង ហើយសន្ទះជួយកាត់បន្ថយលំហូរថយក្រោយ។'),
  veins_pelvis: text('Pelvic veins drain pelvic organs and tissues into larger veins returning blood to the heart.', 'Les veines pelviennes drainent les organes et tissus du bassin vers les veines qui ramènent le sang au cœur.', 'សរសៃវ៉ែនអាងត្រគាកបង្ហូរឈាមពីសរីរាង្គនិងជាលិកាអាងត្រគាកទៅសរសៃវ៉ែនធំដែលនាំឈាមទៅបេះដូង។'),
}

const chapter = (title, slug) => ({
  title: `OpenStax Anatomy & Physiology 2e: ${title}`,
  url: `https://openstax.org/books/anatomy-and-physiology-2e/pages/${slug}`,
})

const sources = {
  joints: chapter('Classification of Joints', '9-1-classification-of-joints'),
  muscles: chapter('Interactions of Skeletal Muscles', '11-1-interactions-of-skeletal-muscles-their-fascicle-arrangement-and-their-lever-systems'),
  bone: chapter('Functions of the Skeletal System', '6-1-the-functions-of-the-skeletal-system'),
  axial: chapter('The Axial Skeleton', '7-introduction'),
  appendicular: chapter('The Appendicular Skeleton', '8-introduction'),
  skin: chapter('The Integumentary System', '5-introduction'),
  nervous: chapter('The Central Nervous System', '13-2-the-central-nervous-system'),
  senses: chapter('Sensory Perception', '14-1-sensory-perception'),
  endocrine: chapter('An Overview of the Endocrine System', '17-1-an-overview-of-the-endocrine-system'),
  heart: chapter('The Cardiovascular System: The Heart', '19-introduction'),
  vessels: chapter('Structure and Function of Blood Vessels', '20-1-structure-and-function-of-blood-vessels'),
  lymphatic: chapter('Anatomy of the Lymphatic and Immune Systems', '21-1-anatomy-of-the-lymphatic-and-immune-systems'),
  respiratory: chapter('Organs and Structures of the Respiratory System', '22-1-organs-and-structures-of-the-respiratory-system'),
  digestive: chapter('Overview of the Digestive System', '23-1-overview-of-the-digestive-system'),
  oral: chapter('The Mouth, Pharynx, and Esophagus', '23-3-the-mouth-pharynx-and-esophagus'),
  urinary: chapter('Gross Anatomy of Urine Transport', '25-2-gross-anatomy-of-urine-transport'),
  reproductive: chapter('The Reproductive System', '27-introduction'),
}

function baseKey(key) {
  return key.replace(/_[lr]$/, '')
}

function approximateLocation(structure, language = 'en') {
  const name = `${structure.key} ${structure.label}`.toLowerCase()
  const patterns = [
    [/brain|cranial|eye|ear|face|skull|sinus|tongue|mouth|cerebell|brainstem/, 'Head'],
    [/neck|cervical|throat|thyroid|larynx|pharynx/, 'Neck'],
    [/chest|thorax|heart|lung|bronch|rib|sternum|intercostal|diaphragm|thoracic|aorta|pulmonary/, 'Thorax / chest'],
    [/abdomen|abdominal|stomach|liver|pancreas|spleen|intestin|colon|appendix|kidney|adrenal|ureter/, 'Abdomen'],
    [/pelv|bladder|uter|ovary|prostate|testis|vagina|penis|rectum|reproductive/, 'Pelvis'],
    [/arm|shoulder|deltoid|forearm|wrist|hand|elbow|humerus|clavicle|scapula/, 'Upper limb'],
    [/leg|thigh|knee|calf|foot|ankle|femur|tibia|fibula|quadriceps|hamstring|shin|gluteal/, 'Lower limb'],
    [/back|spine|vertebr|spinal|sacrum|coccyx/, 'Back / trunk'],
    [/skin|integument/, 'Body surface'],
  ]
  const region = patterns.find(([pattern]) => pattern.test(name))?.[1] ?? 'Multiple regions / see the highlighted 3D model'
  const translations = {
    Head: { fr: 'Tête', km: 'ក្បាល' }, Neck: { fr: 'Cou', km: 'ក' }, 'Thorax / chest': { fr: 'Thorax / poitrine', km: 'ទ្រូង' },
    Abdomen: { fr: 'Abdomen', km: 'ពោះ' }, Pelvis: { fr: 'Bassin', km: 'អាងត្រគាក' }, 'Upper limb': { fr: 'Membre supérieur', km: 'អវយវៈលើ' },
    'Lower limb': { fr: 'Membre inférieur', km: 'អវយវៈក្រោម' }, 'Back / trunk': { fr: 'Dos / tronc', km: 'ខ្នង / ដងខ្លួន' },
    'Body surface': { fr: 'Surface du corps', km: 'ផ្ទៃរាងកាយ' }, 'Multiple regions / see the highlighted 3D model': { fr: 'Plusieurs régions / voir le modèle 3D en surbrillance', km: 'តំបន់ជាច្រើន / មើលម៉ូដែល 3D ដែលបានបន្លិច' },
  }
  return translations[region]?.[language] ?? region
}
const systemContext = {
  Musculoskeletal: text('Bones, joints, and muscles work together to support the body, protect organs, and produce controlled movement.', 'Les os, les articulations et les muscles soutiennent le corps, protègent les organes et permettent les mouvements.', 'ឆ្អឹង សន្លាក់ និងសាច់ដុំធ្វើការរួមគ្នាដើម្បីទ្រទ្រង់រាងកាយ ការពារសរីរាង្គ និងបង្កើតចលនា។'),
  Respiratory: text('Air movement and gas exchange work together to bring oxygen into the body and remove carbon dioxide.', 'La circulation de l’air et les échanges gazeux apportent de l’oxygène et éliminent le dioxyde de carbone.', 'ចលនាខ្យល់ និងការផ្លាស់ប្តូរឧស្ម័នជួយនាំអុកស៊ីសែនចូលរាងកាយ និងបញ្ចេញកាបូនឌីអុកស៊ីត។'),
  'Renal / Urinary': text('The urinary system removes wastes and helps regulate water, electrolytes, and acid–base balance.', 'Le système urinaire élimine les déchets et contribue à réguler l’eau, les électrolytes et l’équilibre acido-basique.', 'ប្រព័ន្ធទឹកនោមបញ្ចេញកាកសំណល់ និងជួយគ្រប់គ្រងទឹក អេឡិចត្រូលីត និងតុល្យភាពអាស៊ីត-បាស។'),
  Neurological: text('The nervous system receives information, processes signals, and coordinates responses across the body.', 'Le système nerveux reçoit les informations, traite les signaux et coordonne les réponses du corps.', 'ប្រព័ន្ធប្រសាទទទួលព័ត៌មាន ដំណើរការសញ្ញា និងសម្របសម្រួលការឆ្លើយតបនៅទូទាំងរាងកាយ។'),
  Endocrine: text('Hormone signals travel through the blood and help coordinate activities in other tissues and organs.', 'Les hormones circulent dans le sang et contribuent à coordonner l’activité des tissus et des organes.', 'សញ្ញាអ័រម៉ូនធ្វើដំណើរតាមឈាម និងជួយសម្របសម្រួលសកម្មភាពរបស់ជាលិកា និងសរីរាង្គ។'),
  Digestive: text('The digestive system processes food, absorbs nutrients and water, and moves remaining material toward elimination.', 'Le système digestif transforme les aliments, absorbe les nutriments et l’eau, puis achemine les résidus vers leur élimination.', 'ប្រព័ន្ធរំលាយអាហារកែច្នៃអាហារ ស្រូបយកសារធាតុចិញ្ចឹម និងទឹក ហើយបញ្ជូនសំណល់ទៅបញ្ចេញ។'),
  Reproductive: text('Reproductive structures may produce or transport gametes, support hormone signaling, or contribute to reproduction.', 'Les structures reproductrices peuvent produire ou transporter les gamètes, participer aux signaux hormonaux ou à la reproduction.', 'រចនាសម្ព័ន្ធបន្តពូជអាចផលិត ឬដឹកជញ្ជូនកោសិកាបន្តពូជ និងចូលរួមក្នុងសញ្ញាអ័រម៉ូន ឬការបន្តពូជ។'),
  'Eye / Sensory': text('Sensory structures detect or process information so the nervous system can interpret signals from the environment or body.', 'Les structures sensorielles détectent ou traitent des informations que le système nerveux interprète.', 'រចនាសម្ព័ន្ធអារម្មណ៍ចាប់យក ឬដំណើរការព័ត៌មានដើម្បីឱ្យប្រព័ន្ធប្រសាទបកស្រាយសញ្ញា។'),
  Cardiovascular: text('The heart and blood vessels circulate blood, delivering oxygen and nutrients and carrying away wastes.', 'Le cœur et les vaisseaux font circuler le sang, apportent l’oxygène et les nutriments et transportent les déchets.', 'បេះដូង និងសរសៃឈាមធ្វើឱ្យឈាមរត់ ដឹកអុកស៊ីសែន និងសារធាតុចិញ្ចឹម ហើយនាំកាកសំណល់ចេញ។'),
  'Oral / ENT': text('Structures of the mouth, throat, and head-and-neck region support eating, swallowing, breathing, hearing, and voice.', 'Les structures de la bouche, de la gorge et de la tête et du cou participent à l’alimentation, la déglutition, la respiration, l’audition et la voix.', 'រចនាសម្ព័ន្ធក្នុងមាត់ បំពង់ក ក្បាល និងក ជួយដល់ការញ៉ាំ ការលេប ការដកដង្ហើម ការស្តាប់ និងសំឡេង។'),
  'Immune / Lymphatic': text('Lymphatic structures move lymph, return tissue fluid to the circulation, and support immune defense.', 'Les structures lymphatiques transportent la lymphe, ramènent le liquide tissulaire dans la circulation et soutiennent la défense immunitaire.', 'រចនាសម្ព័ន្ធទឹករងៃដឹកជញ្ជូនទឹករងៃ បញ្ជូនទឹកជាលិកាត្រឡប់ទៅឈាម និងគាំទ្រការការពារប្រព័ន្ធភាពស៊ាំ។'),
  Skin: text('The integumentary system protects the body surface and contributes to sensation and temperature regulation.', 'Le système tégumentaire protège la surface du corps et participe à la sensation et à la régulation thermique.', 'ប្រព័ន្ធស្បែកការពារផ្ទៃរាងកាយ និងចូលរួមក្នុងការទទួលអារម្មណ៍ និងគ្រប់គ្រងសីតុណ្ហភាព។'),
}

function sourceFor(structure) {
  if (structure.system === 'joints') return sources.joints
  if (structure.system === 'muscles') return sources.muscles
  if (structure.system === 'skin') return sources.skin
  if (structure.system === 'skeleton') {
    return ['spine_cervical', 'spine_lumbar', 'spine_thoracic', 'ribs', 'skull', 'mandible', 'sternum'].includes(baseKey(structure.key))
      ? sources.axial
      : ['foot', 'forearm', 'hand', 'clavicle', 'scapula', 'humerus', 'femur', 'patella', 'lower_leg'].includes(baseKey(structure.key))
        ? sources.appendicular
        : sources.bone
  }
  if (structure.system === 'nerves') return sources.nervous
  if (structure.category === 'Eye / Sensory') return sources.senses
  if (structure.system === 'vessels') return sources.vessels
  if (structure.category === 'Cardiovascular') return structure.key === 'heart' ? sources.heart : sources.vessels
  if (structure.category === 'Immune / Lymphatic') return sources.lymphatic
  if (structure.category === 'Respiratory') return sources.respiratory
  if (structure.category === 'Digestive') return sources.digestive
  if (structure.category === 'Renal / Urinary') return sources.urinary
  if (structure.category === 'Reproductive') return sources.reproductive
  if (structure.category === 'Endocrine') return sources.endocrine
  if (structure.category === 'Oral / ENT') return sources.oral
  return sources.nervous
}

export function anatomyDetailFor(structure, language = 'en') {
  const fact = facts[baseKey(structure.key)] ?? facts[structure.key]
  const query = encodeURIComponent(`${structure.label} anatomy`)
  const primarySource = sourceFor(structure)
  const sources = [
    primarySource,
    {
      title: `NCBI Bookshelf results: ${structure.label}`,
      url: `https://www.ncbi.nlm.nih.gov/books/?term=${query}`,
    },
    {
      title: `MedlinePlus results: ${structure.label}`,
      url: `https://medlineplus.gov/search.html?query=${encodeURIComponent(structure.label)}`,
    },
  ]
  return {
    description: fact?.[language] ?? fact?.en ?? `${structure.label} is part of the ${structure.system} system and works with related structures to support normal body function.`,
    context: systemContext[structure.category]?.[language] ?? systemContext[structure.category]?.en ?? `This structure is grouped under ${structure.category} in the anatomy catalog and works with related structures to support body function.`,
    location: approximateLocation(structure, language),
    source: primarySource,
    sources,
  }
}

export const detailUi = {
  en: { description: 'Description', source: 'Sources & references', copy: 'Copy details', copied: 'Copied', copyFailed: 'Could not copy details' },
  fr: { description: 'Description', source: 'Sources et références', copy: 'Copier les détails', copied: 'Copié', copyFailed: 'Copie impossible' },
  km: { description: 'ការពិពណ៌នា', source: 'ប្រភព និងឯកសារយោង', copy: 'ចម្លងព័ត៌មាន', copied: 'បានចម្លង', copyFailed: 'មិនអាចចម្លងបាន' },
}
