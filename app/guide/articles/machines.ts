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
            '"Name": the name your team uses, for example "PC 70".',
            '"Type": excavator, tractor, truck, crane or other.',
            '"Other names": every other way this machine is called or written. Search finds the machine by any of them.',
            '"Hired from someone else": turn it on for a machine that is not your own.',
            'Brand, model, plate number and notes are optional.',
          ]),
        ],
      },
      {
        heading: 'The card of a machine',
        blocks: [
          text('Tap a machine to open its card. "Edit" at the top opens the form with its fields. The "Costs" block shows the expenses of the machine, the expenses per day of work, and how much of them are repairs and fuel.'),
          text('Below are the recent work of the machine and its repairs. From here you can add work or a repair for this machine at once.'),
          links(['work', 'repairs']),
        ],
      },
      {
        heading: 'When a machine is sold or returned',
        blocks: [
          text('Open the card, tap "Edit" and then "Archive" at the end of the form. An archived machine is not offered in new entries, but its history and the reports stay. It can be restored at any time.'),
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
            '"ชื่อ": ชื่อที่ทีมใช้เรียก เช่น "PC 70"',
            '"ประเภท": รถขุด รถแทรกเตอร์ รถบรรทุก รถเครน หรืออื่น ๆ',
            '"ชื่อเรียกอื่น": ทุกแบบอื่นที่เครื่องจักรคันนี้ถูกเรียกหรือเขียน การค้นหาจะเจอเครื่องจักรจากชื่อใดก็ได้',
            '"เช่าจากผู้อื่น": เปิดสำหรับเครื่องจักรที่ไม่ใช่ของบริษัท',
            'ยี่ห้อ รุ่น ทะเบียน และหมายเหตุ ไม่จำเป็นต้องกรอก',
          ]),
        ],
      },
      {
        heading: 'หน้าของเครื่องจักร',
        blocks: [
          text('แตะที่เครื่องจักรเพื่อเปิดหน้าของมัน ปุ่ม "แก้ไข" ด้านบนเปิดแบบฟอร์มของเครื่องจักร ส่วน "ต้นทุน" แสดงค่าใช้จ่ายของเครื่องจักร ค่าใช้จ่ายต่อวันทำงาน และในนั้นเป็นค่าซ่อมกับค่าน้ำมันเท่าไร'),
          text('ด้านล่างคืองานล่าสุดของเครื่องจักรและงานซ่อม จากหน้านี้เพิ่มงานหรืองานซ่อมของเครื่องจักรคันนี้ได้เลย'),
          links(['work', 'repairs']),
        ],
      },
      {
        heading: 'เมื่อขายหรือคืนเครื่องจักร',
        blocks: [
          text('เปิดหน้าของเครื่องจักร แตะ "แก้ไข" แล้วแตะ "เก็บถาวร" ที่ท้ายแบบฟอร์ม เครื่องจักรที่เก็บถาวรแล้วจะไม่แสดงให้เลือกในรายการใหม่ แต่ประวัติและรายงานยังอยู่ และกู้คืนได้ทุกเมื่อ'),
          note('เครื่องจักรไม่ถูกลบ ตัวเลขของสัปดาห์เก่าจึงยังคงเดิม'),
        ],
      },
    ],
  },
  ru: {
    title: 'Техника',
    summary: 'Список машин, с которыми работает компания. Каждая запись о работе, каждый ремонт и большинство расходов указывают на машину.',
    sections: [
      {
        heading: 'Добавить машину',
        blocks: [
          text('Откройте "Еще", потом "Техника", и добавьте машину. Обязательно только название.'),
          list([
            '"Название": как машину зовет команда, например "PC 70".',
            '"Тип": экскаватор, трактор, грузовик, кран или другое.',
            '"Другие названия": все остальные варианты, как эту машину называют и пишут. Поиск находит машину по любому из них.',
            '"Арендована у других": включите для машины, которая не ваша собственная.',
            'Марка, модель, госномер и заметки необязательны.',
          ]),
        ],
      },
      {
        heading: 'Карточка машины',
        blocks: [
          text('Нажмите на машину, чтобы открыть ее карточку. "Изменить" в верхней строке открывает форму с ее полями. Блок "Затраты" показывает расходы машины, расходы на день работы и сколько из них ремонты и топливо.'),
          text('Ниже находятся недавняя работа машины и ее ремонты. Отсюда можно сразу добавить работу или ремонт для этой машины.'),
          links(['work', 'repairs']),
        ],
      },
      {
        heading: 'Когда машину продали или вернули',
        blocks: [
          text('Откройте карточку, нажмите "Изменить" и в конце формы "В архив". Машина в архиве не предлагается в новых записях, но ее история и отчеты остаются. Ее можно восстановить в любой момент.'),
          note('Машина никогда не удаляется, поэтому старые недели сохраняют свои цифры.'),
        ],
      },
    ],
  },
}
