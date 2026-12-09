import type { GuideArticle } from '../types'
import { links, note, steps, text } from '../types'

export const repairs: GuideArticle = {
  slug: 'repairs',
  group: 'daily',
  icon: 'i-lucide-wrench',
  appLink: '/app/repairs',
  en: {
    title: 'Repairs',
    summary: 'A repair collects several purchases for one breakdown, so you see what it cost in total.',
    sections: [
      {
        heading: 'Open a repair',
        blocks: [
          steps([
            'Open "Expenses" and tap "Repairs".',
            'Add a repair: the machine, what is repaired and the day it started.',
            'Leave "Finished" empty while the repair goes on.',
          ]),
        ],
      },
      {
        heading: 'Add the purchases',
        blocks: [
          text('When you enter an expense for this breakdown, choose the repair in the expense form. The machine is taken from the repair.'),
          text('The card of the repair shows its expenses and "Cost of the repair", the sum of them. Photos of the breakdown can be attached to the repair itself.'),
          links(['expenses']),
        ],
      },
      {
        heading: 'Finish the repair',
        blocks: [
          text('Enter the date in "Finished". The repair moves from "In progress" to "Finished", and its cost stays in the history of the machine.'),
          note('Deleting a repair does not delete its expenses. They stay in the list without a repair.'),
          links(['machines']),
        ],
      },
    ],
  },
  th: {
    title: 'งานซ่อม',
    summary: 'งานซ่อมรวมการซื้อหลายครั้งของการเสียครั้งเดียวไว้ด้วยกัน ทำให้เห็นว่าใช้เงินรวมเท่าไร',
    sections: [
      {
        heading: 'เปิดงานซ่อม',
        blocks: [
          steps([
            'เปิด "ค่าใช้จ่าย" แล้วแตะ "งานซ่อม"',
            'เพิ่มงานซ่อม: เครื่องจักร ซ่อมอะไร และวันที่เริ่มซ่อม',
            'เว้นช่อง "เสร็จ" ว่างไว้ระหว่างที่ยังซ่อมอยู่',
          ]),
        ],
      },
      {
        heading: 'เพิ่มการซื้อ',
        blocks: [
          text('เมื่อบันทึกค่าใช้จ่ายของการเสียครั้งนี้ ให้เลือกงานซ่อมในฟอร์มค่าใช้จ่าย เครื่องจักรจะถูกใส่ตามงานซ่อม'),
          text('หน้าของงานซ่อมแสดงค่าใช้จ่ายและ "ค่าใช้จ่ายของงานซ่อม" ซึ่งเป็นยอดรวม รูปของการเสียแนบไว้กับงานซ่อมได้'),
          links(['expenses']),
        ],
      },
      {
        heading: 'ปิดงานซ่อม',
        blocks: [
          text('ใส่วันที่ในช่อง "เสร็จ" งานซ่อมจะย้ายจาก "กำลังซ่อม" ไป "ซ่อมเสร็จแล้ว" และค่าใช้จ่ายยังอยู่ในประวัติของเครื่องจักร'),
          note('การลบงานซ่อมไม่ลบค่าใช้จ่าย ค่าใช้จ่ายยังอยู่ในรายการโดยไม่ผูกกับงานซ่อม'),
          links(['machines']),
        ],
      },
    ],
  },
  ru: {
    title: 'Ремонты',
    summary: 'Ремонт собирает несколько покупок на одну поломку, и вы видите, во сколько она обошлась в сумме.',
    sections: [
      {
        heading: 'Открыть ремонт',
        blocks: [
          steps([
            'Откройте "Расходы" и нажмите "Ремонты".',
            'Добавьте ремонт: машина, что ремонтируется и день начала.',
            'Оставьте "Закончен" пустым, пока ремонт идет.',
          ]),
        ],
      },
      {
        heading: 'Добавить покупки',
        blocks: [
          text('Когда вносите расход на эту поломку, выберите ремонт в форме расхода. Машина берется из ремонта.'),
          text('Карточка ремонта показывает его расходы и "Стоимость ремонта", их сумму. Фото поломки можно прикрепить к самому ремонту.'),
          links(['expenses']),
        ],
      },
      {
        heading: 'Закончить ремонт',
        blocks: [
          text('Укажите дату в "Закончен". Ремонт переходит из "В работе" в "Закончены", а его стоимость остается в истории машины.'),
          note('Удаление ремонта не удаляет его расходы. Они остаются в списке без ремонта.'),
          links(['machines']),
        ],
      },
    ],
  },
}
