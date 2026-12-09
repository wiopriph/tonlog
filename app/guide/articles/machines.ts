import type { GuideArticle } from '../types'
import { links, list, note, text } from '../types'

export const machines: GuideArticle = {
  slug: 'machines',
  group: 'start',
  icon: 'i-lucide-tractor',
  appLink: '/app/equipment',
  en: {
    title: 'Machines',
    summary: 'The list of machines the company works with. Every work entry, every repair and most expenses point to a machine.',
    sections: [
      {
        heading: 'Add a machine',
        blocks: [
          text('Open "More", then "Machines", and add a machine. Only the name is required.'),
          list([
            '"Name": the name your team uses in the chat, for example "PC 70".',
            '"Type": excavator, tractor, truck, crane or other.',
            '"Other names": every way this machine is written in the chat, in Thai and in Latin letters. Search finds the machine by any of them.',
            '"Hired from someone else": turn it on for a machine that is not your own.',
            'Brand, model, plate number and notes are optional.',
          ]),
        ],
      },
      {
        heading: 'The card of a machine',
        blocks: [
          text('Tap a machine to open its card. The "Costs" block shows the expenses of the machine, the expenses per day of work, and how much of them are repairs and fuel.'),
          text('Below are the recent work of the machine and its repairs. From here you can add work or a repair for this machine at once.'),
          links(['work', 'repairs']),
        ],
      },
      {
        heading: 'When a machine is sold or returned',
        blocks: [
          text('Open the card and tap "Archive". An archived machine is not offered in new entries, but its history and the reports stay. It can be restored at any time.'),
          note('A machine is never deleted, so old weeks keep their numbers.'),
        ],
      },
    ],
  },
  th: {
    title: 'เครื่องจักร',
    summary: 'รายชื่อเครื่องจักรที่บริษัทใช้ทำงาน รายการงานทุกรายการ งานซ่อมทุกงาน และค่าใช้จ่ายส่วนใหญ่ผูกกับเครื่องจักร',
    sections: [
      {
        heading: 'เพิ่มเครื่องจักร',
        blocks: [
          text('เปิด "เพิ่มเติม" แล้วเปิด "เครื่องจักร" และเพิ่มเครื่องจักร ต้องกรอกแค่ชื่อ'),
          list([
            '"ชื่อ": ชื่อที่ทีมใช้เรียกในแชต เช่น "PC 70"',
            '"ประเภท": รถขุด รถแทรกเตอร์ รถบรรทุก รถเครน หรืออื่น ๆ',
            '"ชื่อเรียกอื่น": ทุกแบบที่เครื่องจักรคันนี้ถูกเขียนในแชต ทั้งภาษาไทยและตัวอักษรอังกฤษ การค้นหาจะเจอเครื่องจักรจากชื่อใดก็ได้',
            '"เช่าจากผู้อื่น": เปิดสำหรับเครื่องจักรที่ไม่ใช่ของบริษัท',
            'ยี่ห้อ รุ่น ทะเบียน และหมายเหตุ ไม่จำเป็นต้องกรอก',
          ]),
        ],
      },
      {
        heading: 'หน้าของเครื่องจักร',
        blocks: [
          text('แตะที่เครื่องจักรเพื่อเปิดหน้าของมัน ส่วน "ต้นทุน" แสดงค่าใช้จ่ายของเครื่องจักร ค่าใช้จ่ายต่อวันทำงาน และในนั้นเป็นค่าซ่อมกับค่าน้ำมันเท่าไร'),
          text('ด้านล่างคืองานล่าสุดของเครื่องจักรและงานซ่อม จากหน้านี้เพิ่มงานหรืองานซ่อมของเครื่องจักรคันนี้ได้เลย'),
          links(['work', 'repairs']),
        ],
      },
      {
        heading: 'เมื่อขายหรือคืนเครื่องจักร',
        blocks: [
          text('เปิดหน้าของเครื่องจักรแล้วแตะ "เก็บถาวร" เครื่องจักรที่เก็บถาวรแล้วจะไม่แสดงให้เลือกในรายการใหม่ แต่ประวัติและรายงานยังอยู่ และกู้คืนได้ทุกเมื่อ'),
          note('เครื่องจักรไม่ถูกลบ ตัวเลขของสัปดาห์เก่าจึงยังคงเดิม'),
        ],
      },
    ],
  },
}
