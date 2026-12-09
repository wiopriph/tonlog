import type { GuideArticle } from '../types'
import { links, list, note, steps, text } from '../types'

export const team: GuideArticle = {
  slug: 'team',
  group: 'result',
  icon: 'i-lucide-users',
  appLink: '/app/settings',
  en: {
    title: 'Team and settings',
    summary: 'Who has access to the company, and what only the owner can change.',
    sections: [
      {
        heading: 'Two roles',
        blocks: [
          list([
            '"Owner": the person who created the company. Changes the settings, invites people and revokes access.',
            '"Manager": sees and edits everything in the company except the settings and the members.',
          ]),
          text('Workers are not members. They are entered in "Employees" and do not sign in.'),
        ],
      },
      {
        heading: 'Invite a partner',
        blocks: [
          steps([
            'As the owner, open "More", then "Settings", and tap "Invite partner".',
            'Enter the email and tap "Invite". Tonlog sends a letter with a link.',
            'The person opens the link from the letter and signs in. They see the same company and the same numbers.',
          ]),
          note('In "Members" the owner can send the invitation again or tap "Revoke access". After that the person no longer sees or changes anything in the company.'),
        ],
      },
      {
        heading: 'Settings of the company',
        blocks: [
          list([
            'The name, the currency and the time zone. The currency is locked after the first expense or payment.',
            '"Start of tracking": the day from which money and debts are counted, and the money the company had that morning.',
          ]),
          links(['getting-started']),
        ],
      },
      {
        heading: 'Your profile',
        blocks: [
          text('Under "Profile" change your name and the language of the interface: English or Thai. Each person chooses their own language. In Thai the year is shown in the Buddhist era.'),
          text('"Sign out" is at the bottom of "More" on a phone and at the bottom of the left menu on a computer.'),
        ],
      },
    ],
  },
  th: {
    title: 'ทีมและการตั้งค่า',
    summary: 'ใครเข้าถึงบริษัทได้ และอะไรที่เฉพาะเจ้าของเท่านั้นที่เปลี่ยนได้',
    sections: [
      {
        heading: 'สองบทบาท',
        blocks: [
          list([
            '"เจ้าของ": คนที่สร้างบริษัท เปลี่ยนการตั้งค่า เชิญคน และยกเลิกสิทธิ์ได้',
            '"ผู้จัดการ": เห็นและแก้ไขทุกอย่างในบริษัทได้ ยกเว้นการตั้งค่าและสมาชิก',
          ]),
          text('พนักงานไม่ใช่สมาชิก พนักงานถูกบันทึกไว้ใน "พนักงาน" และไม่ต้องเข้าสู่ระบบ'),
        ],
      },
      {
        heading: 'เชิญหุ้นส่วน',
        blocks: [
          steps([
            'ในฐานะเจ้าของ เปิด "เพิ่มเติม" แล้วเปิด "การตั้งค่า" และแตะ "เชิญหุ้นส่วน"',
            'ใส่อีเมลแล้วแตะ "เชิญ" Tonlog จะส่งอีเมลพร้อมลิงก์',
            'คนที่ได้รับเปิดลิงก์จากอีเมลแล้วเข้าสู่ระบบ จะเห็นบริษัทเดียวกันและตัวเลขเดียวกัน',
          ]),
          note('ใน "สมาชิก" เจ้าของส่งคำเชิญอีกครั้งได้ หรือแตะ "ยกเลิกสิทธิ์" หลังจากนั้นคนนั้นจะไม่เห็นและแก้ไขอะไรในบริษัทไม่ได้อีก'),
        ],
      },
      {
        heading: 'การตั้งค่าของบริษัท',
        blocks: [
          list([
            'ชื่อ สกุลเงิน และเขตเวลา สกุลเงินจะถูกล็อกหลังจากมีค่าใช้จ่ายหรือรายการเงินรายการแรก',
            '"วันเริ่มบันทึกบัญชี": วันที่เริ่มนับเงินและยอดค้าง และเงินที่บริษัทมีในเช้าวันนั้น',
          ]),
          links(['getting-started']),
        ],
      },
      {
        heading: 'โปรไฟล์ของคุณ',
        blocks: [
          text('ในหัวข้อ "โปรไฟล์" เปลี่ยนชื่อของคุณและภาษาของหน้าจอได้: อังกฤษหรือไทย แต่ละคนเลือกภาษาของตัวเอง ในภาษาไทยปีจะแสดงเป็นพุทธศักราช'),
          text('ปุ่มออกจากระบบอยู่ด้านล่างของ "เพิ่มเติม" บนโทรศัพท์ และอยู่ด้านล่างของเมนูด้านซ้ายบนคอมพิวเตอร์'),
        ],
      },
    ],
  },
}
