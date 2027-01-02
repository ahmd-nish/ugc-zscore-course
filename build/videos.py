"""Our videos. The order here is the order in the "Our videos" part of the page.
A new video: add one entry, put its cover in public/img/v/<id>.webp (720 x 405), run python build/pages.py and the tests, push.
stream: B M C A E T = shown on top of the results of that stream. also: streams that see it there as a second video (short: its title on that smaller card). first: shown there while a stream has no video yet.
start: the page keeps the video hidden until this time (UTC), so a scheduled video can be added before it is public."""
VIDEOS=[
 dict(id='jiakltnFf1s',en='The Z-score, island merit and district quota',si='Z අගය, කුසලතා පදනම සහ දිස්ත්‍රික් කෝටාව',ta='Z புள்ளி, திறமை அடிப்படை, மாவட்ட ஒதுக்கீடு'),
 dict(id='lufoaflI4V4',first=1,en='UGC boat rounds and the order of your courses',si='UGC තේරීම් වට (Boat rounds) සහ පාඨමාලා අනුපිළිවෙළ',ta='UGC தெரிவுச் சுற்றுகளும் (Boat rounds) கற்கைநெறி வரிசையும்'),
 dict(id='as5-Bdov1ws',stream='B',en='A/L Biology: all 36 courses, jobs and pay',si='උසස් පෙළ Bio: පාඨමාලා 36ම, රැකියා සහ වැටුප්',ta='உயர்தர Bio: 36 கற்கைநெறிகள், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='-gDy8gCMgKU',stream='M',en='A/L Maths: all 57 courses, jobs and pay',si='උසස් පෙළ Maths: පාඨමාලා 57ම, රැකියා සහ වැටුප්',ta='உயர்தர Maths: 57 கற்கைநெறிகள், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='aRcGhXn01cs',stream='C',en='A/L Commerce: all 41 courses, jobs and pay',si='උසස් පෙළ වාණිජ්‍යය: පාඨමාලා 41ම, රැකියා සහ වැටුප්',ta='உயர்தர வணிகவியல்: 41 கற்கைநெறிகள், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='-JkLM4ziHBo',stream='A',start='2027-01-01T04:35:00Z',en='A/L Arts: all 47 courses, Law, jobs and pay',si='උසස් පෙළ කලා: පාඨමාලා 47ම, නීතිය, රැකියා සහ වැටුප්',ta='உயர்தர கலை: 47 கற்கைநெறிகள், சட்டம், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='QX3Obx7BFXw',also='BM',short=dict(en='BSc degrees: subjects, jobs and pay',si='BSc උපාධි: විෂයයන්, රැකියා සහ වැටුප්',ta='BSc பட்டங்கள்: பாடங்கள், வேலைகள், சம்பளம்'),start='2027-01-02T04:35:00Z',en='Biological Science and Physical Science degrees: subjects, jobs and pay',si='Biological Science සහ Physical Science උපාධි: විෂයයන්, රැකියා සහ වැටුප්',ta='Biological Science, Physical Science பட்டங்கள்: பாடங்கள், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='1k1CNUUfBtk',stream='E',start='2027-01-03T04:35:00Z',en='A/L Engineering Technology: all 21 courses, jobs and pay',si='උසස් පෙළ ඉංජිනේරු තාක්ෂණවේදය: පාඨමාලා 21ම, රැකියා සහ වැටුප්',ta='உயர்தர பொறியியல் தொழில்நுட்பம்: 21 கற்கைநெறிகள், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='QjDd9IlS3Rk',stream='T',start='2027-01-05T04:35:00Z',en='A/L Biosystems Technology: all 21 courses, jobs and pay',si='උසස් පෙළ ජෛවපද්ධති තාක්ෂණවේදය: පාඨමාලා 21ම, රැකියා සහ වැටුප්',ta='உயர்தர உயிர் முறைமைகள் தொழில்நுட்பம்: 21 கற்கைநெறிகள், வேலைவாய்ப்புகள், சம்பளம்'),
 dict(id='tOM9rUQBZAE',en='IT aptitude test guide, with model papers',si='IT යෝග්‍යතා පරීක්ෂණ මාර්ගෝපදේශය, ආදර්ශ ප්‍රශ්න පත්‍ර සමඟ',ta='IT உளச்சார்புப் பரீட்சை வழிகாட்டி, மாதிரி வினாத்தாள்களுடன்'),
 dict(id='_fgvmU3sUws',en='How to enter the field of AI in Sri Lanka',si='ශ්‍රී ලංකාවේ කෘත්‍රිම බුද්ධි (AI) ක්ෂේත්‍රයට පිවිසෙන ආකාරය',ta='இலங்கையில் செயற்கை நுண்ணறிவுத் (AI) துறையில் நுழைவது எப்படி'),
]
