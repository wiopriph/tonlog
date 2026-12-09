import type { GuideArticle } from '../types'
import { links, list, note, steps, text } from '../types'

export const gettingStarted: GuideArticle = {
  slug: 'getting-started',
  group: 'start',
  icon: 'i-lucide-flag',
  appLink: '/app',
  en: {
    title: 'First steps',
    summary: 'What to do on the first day, in order. It takes about half an hour.',
    sections: [
      {
        heading: 'Create the account and the company',
        blocks: [
          steps([
            'On tonlog.com tap "Try Tonlog" and create an account with an email and a password, or with Google.',
            'Enter the company name, the currency and the time zone, then tap "Create company".',
          ]),
          note('Choose the currency carefully. After the first expense or payment is entered it cannot be changed.'),
        ],
      },
      {
        heading: 'Add what you work with',
        blocks: [
          steps([
            'Open "More", then "Machines", and add every machine under the name your team uses in the chat.',
            'Open "Employees" and add every worker with a daily rate.',
            'Open "Orders" and add the jobs that are going on now. The client is added right in the order form.',
          ]),
          links(['machines', 'payroll', 'orders']),
        ],
      },
      {
        heading: 'Tell Tonlog where to start counting',
        blocks: [
          text('Tonlog counts money and debts from one day that you choose. Everything before it is inside the opening numbers.'),
          steps([
            'Open "More", then "Settings", and find "Start of tracking".',
            'Enter the start date and the money the company had that morning: cash plus bank accounts as one number.',
            'If a client or a shop already owed money on that day, enter it in the card of the contact as an old debt. Do the same for an employee.',
          ]),
          note('Until the start date is set, Tonlog shows the movement of money, but not the balance and the debts. Only the owner can change it.'),
        ],
      },
      {
        heading: 'Invite your partner',
        blocks: [
          text('In "Settings" tap "Invite partner" and enter the email. The partner sees and edits everything in the company except the settings and the members.'),
          text('Workers do not sign in to Tonlog. You keep their timesheet yourself.'),
          links(['team']),
        ],
      },
      {
        heading: 'Put Tonlog on the phone',
        blocks: [
          list([
            'Open tonlog.com in the browser of the phone, open the browser menu and choose "Add to Home Screen". Tonlog then opens like an app.',
            'The language is changed in "Settings", under "Profile": English or Thai. Each person chooses their own.',
          ]),
        ],
      },
    ],
  },
  th: {
    title: 'ขั้นตอนแรก',
    summary: 'สิ่งที่ต้องทำในวันแรก ตามลำดับ ใช้เวลาประมาณครึ่งชั่วโมง',
    sections: [
      {
        heading: 'สร้างบัญชีและบริษัท',
        blocks: [
          steps([
            'ที่ tonlog.com แตะ "ลองใช้ Tonlog" แล้วสร้างบัญชีด้วยอีเมลและรหัสผ่าน หรือด้วย Google',
            'ใส่ชื่อบริษัท สกุลเงิน และเขตเวลา แล้วแตะ "สร้างบริษัท"',
          ]),
          note('เลือกสกุลเงินให้ดี หลังจากบันทึกค่าใช้จ่ายหรือรายการเงินรายการแรกแล้วจะเปลี่ยนไม่ได้'),
        ],
      },
      {
        heading: 'เพิ่มสิ่งที่คุณใช้ทำงาน',
        blocks: [
          steps([
            'เปิด "เพิ่มเติม" แล้วเปิด "เครื่องจักร" เพิ่มเครื่องจักรทุกคันด้วยชื่อที่ทีมใช้เรียกในแชต',
            'เปิด "พนักงาน" เพิ่มพนักงานทุกคนพร้อมค่าแรงรายวัน',
            'เปิด "ออเดอร์" เพิ่มงานที่กำลังทำอยู่ตอนนี้ ลูกค้าเพิ่มได้ในฟอร์มออเดอร์เลย',
          ]),
          links(['machines', 'payroll', 'orders']),
        ],
      },
      {
        heading: 'บอก Tonlog ว่าเริ่มนับจากวันไหน',
        blocks: [
          text('Tonlog นับเงินและยอดค้างจากวันเดียวที่คุณเลือก ทุกอย่างก่อนวันนั้นรวมอยู่ในตัวเลขตั้งต้นแล้ว'),
          steps([
            'เปิด "เพิ่มเติม" แล้วเปิด "การตั้งค่า" หาหัวข้อ "วันเริ่มบันทึกบัญชี"',
            'ใส่วันเริ่มต้นและเงินที่บริษัทมีในเช้าวันนั้น: เงินสดรวมกับบัญชีธนาคารเป็นตัวเลขเดียว',
            'ถ้าลูกค้าหรือร้านค้าค้างเงินกันอยู่แล้วในวันนั้น ให้ใส่ในหน้าของผู้ติดต่อเป็นยอดค้างเก่า พนักงานก็ทำแบบเดียวกัน',
          ]),
          note('ถ้ายังไม่ตั้งวันเริ่มต้น Tonlog จะแสดงการเคลื่อนไหวของเงิน แต่ไม่แสดงยอดคงเหลือและยอดค้าง เฉพาะเจ้าของเท่านั้นที่แก้ได้'),
        ],
      },
      {
        heading: 'เชิญหุ้นส่วน',
        blocks: [
          text('ใน "การตั้งค่า" แตะ "เชิญหุ้นส่วน" แล้วใส่อีเมล หุ้นส่วนเห็นและแก้ไขทุกอย่างในบริษัทได้ ยกเว้นการตั้งค่าและสมาชิก'),
          text('พนักงานไม่ต้องเข้าสู่ระบบ Tonlog คุณเป็นคนลงเวลาให้เอง'),
          links(['team']),
        ],
      },
      {
        heading: 'ติดตั้ง Tonlog บนโทรศัพท์',
        blocks: [
          list([
            'เปิด tonlog.com ในเบราว์เซอร์ของโทรศัพท์ เปิดเมนูของเบราว์เซอร์แล้วเลือก "เพิ่มไปยังหน้าจอโฮม" จากนั้น Tonlog จะเปิดได้เหมือนแอป',
            'เปลี่ยนภาษาได้ใน "การตั้งค่า" หัวข้อ "โปรไฟล์": อังกฤษหรือไทย แต่ละคนเลือกของตัวเอง',
          ]),
        ],
      },
    ],
  },
}
