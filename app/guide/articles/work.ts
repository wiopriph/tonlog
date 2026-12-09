import type { GuideArticle } from '../types'
import { links, list, note, steps, text } from '../types'

export const work: GuideArticle = {
  slug: 'work',
  group: 'daily',
  icon: 'i-lucide-calendar-days',
  appLink: '/app/work',
  en: {
    title: 'Work',
    summary: 'What each machine did each day: hours or trips. This is the base for charging the clients.',
    sections: [
      {
        heading: 'The table of the week',
        blocks: [
          text('Open "Work". The rows are the machines, the columns are the days of the week. A cell shows the hours and the trips of the machine on that day.'),
          text('Tap a cell to add work or to open the day. The arrows move to the previous and the next week.'),
        ],
      },
      {
        heading: 'Add a work entry',
        blocks: [
          steps([
            'Choose the date and the machine.',
            'Choose the order if you already know it. It is optional: the order can also be set later, when you charge the client.',
            'Enter the work. "From - to" is for the start and the end, with several intervals if the machine moved between sites. "Total time" is for when only the hours are known. "Trips" is for trucks.',
            'The place and the description are optional. Paste the message from the chat into "Original message" to keep the proof.',
            'Tap "Save", or "Save and add another" to enter the next machine at once.',
          ]),
          note('Enter the net working time. Lunch is not subtracted again.'),
        ],
      },
      {
        heading: 'Faster entry',
        blocks: [
          list([
            'On the screen of a day, "Repeat previous day" copies the entries of the latest day with work into an empty day. You then change only what differs.',
            'When an order is chosen, its place is filled in by itself.',
            'One machine cannot have two entries at the same time on the same day: Tonlog warns about the overlap.',
          ]),
        ],
      },
      {
        heading: 'When something is unclear',
        blocks: [
          text('Turn on "To clarify" and save. The entry is kept, but it is not counted in the totals and is not offered for charging. Its cell in the table is yellow, and "Home" reminds you about it.'),
        ],
      },
      {
        heading: 'Work that is already charged',
        blocks: [
          text('After the work is charged to the client, its machine, date, amount of work and order are locked. To change them, open the charge and take the entry out of it first. The place and the description can always be changed.'),
          links(['orders', 'charges']),
        ],
      },
    ],
  },
  th: {
    title: 'งาน',
    summary: 'เครื่องจักรแต่ละคันทำอะไรในแต่ละวัน: ชั่วโมงหรือเที่ยว นี่คือฐานสำหรับการเรียกเก็บเงินจากลูกค้า',
    sections: [
      {
        heading: 'ตารางของสัปดาห์',
        blocks: [
          text('เปิด "งาน" แถวคือเครื่องจักร คอลัมน์คือวันในสัปดาห์ แต่ละช่องแสดงชั่วโมงและเที่ยวของเครื่องจักรในวันนั้น'),
          text('แตะที่ช่องเพื่อเพิ่มงานหรือเปิดดูวันนั้น ลูกศรใช้เลื่อนไปสัปดาห์ก่อนหน้าและสัปดาห์ถัดไป'),
        ],
      },
      {
        heading: 'เพิ่มรายการงาน',
        blocks: [
          steps([
            'เลือกวันที่และเครื่องจักร',
            'เลือกออเดอร์ถ้ารู้อยู่แล้ว ไม่บังคับ: กำหนดออเดอร์ทีหลังตอนเรียกเก็บจากลูกค้าก็ได้',
            'ใส่งาน "เริ่ม - เลิก" ใช้ใส่เวลาเริ่มและเวลาเลิก ใส่ได้หลายช่วงถ้าเครื่องจักรย้ายหน้างาน "เวลารวม" ใช้เมื่อรู้แค่จำนวนชั่วโมง "เที่ยว" ใช้กับรถบรรทุก',
            'หน้างานและคำอธิบายไม่บังคับ วางข้อความจากแชตลงใน "ข้อความต้นฉบับ" เพื่อเก็บไว้เป็นหลักฐาน',
            'แตะ "บันทึก" หรือ "บันทึกและเพิ่มอีก" เพื่อใส่เครื่องจักรคันถัดไปทันที',
          ]),
          note('ใส่เวลาทำงานสุทธิ ระบบจะไม่หักเวลาพักเที่ยงซ้ำอีก'),
        ],
      },
      {
        heading: 'บันทึกให้เร็วขึ้น',
        blocks: [
          list([
            'ในหน้าจอของวัน ปุ่ม "ทำซ้ำวันก่อนหน้า" คัดลอกรายการของวันล่าสุดที่มีงานมาใส่ในวันที่ยังว่าง แล้วคุณแก้เฉพาะส่วนที่ต่างกัน',
            'เมื่อเลือกออเดอร์ หน้างานของออเดอร์จะถูกใส่ให้เอง',
            'เครื่องจักรคันเดียวมีสองรายการในเวลาเดียวกันของวันเดียวกันไม่ได้: Tonlog จะเตือนเมื่อเวลาซ้อนกัน',
          ]),
        ],
      },
      {
        heading: 'เมื่อมีอะไรไม่ชัดเจน',
        blocks: [
          text('เปิด "ต้องตรวจสอบ" แล้วบันทึก รายการจะถูกเก็บไว้ แต่ไม่นับในยอดรวมและไม่ถูกเสนอให้เรียกเก็บ ช่องของรายการในตารางจะเป็นสีเหลือง และ "หน้าหลัก" จะเตือนให้'),
        ],
      },
      {
        heading: 'งานที่เรียกเก็บแล้ว',
        blocks: [
          text('หลังจากเรียกเก็บงานจากลูกค้าแล้ว เครื่องจักร วันที่ ปริมาณงาน และออเดอร์ของรายการจะถูกล็อก ถ้าจะแก้ ให้เปิดรายการเรียกเก็บแล้วนำรายการงานออกก่อน ส่วนหน้างานและคำอธิบายแก้ได้เสมอ'),
          links(['orders', 'charges']),
        ],
      },
    ],
  },
}
