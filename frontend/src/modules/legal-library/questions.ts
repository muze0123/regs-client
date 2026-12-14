import { useAuthStore } from '../auth/stores/auth';
import { sourceDetailId } from './regulations';

import sampleDiagram from '../../assets/legal-library/ip-qa/sample.svg';
import reviewDiagram from '../../assets/legal-library/ip-qa/review.svg';

export type QuestionStatus = '待回复' | '已回复' | '回复中' | '已撤回';

export interface QuestionReply {
  richContent?: string;
  time: string;
  attachments?: File[];
  hours: number;
  content: string;
}

export interface NewRegulationQuestion {
  regulationId: string;
  number: string;
  country: string;
  version?: string;
  clause: string;
  title: string;
  content: string;
  attachments: File[];
}

export interface RegulationQuestion extends NewRegulationQuestion {
  id: string;
  userId: string;
  visibleTo?: string[];
  author: string;
  created: string;
  status: QuestionStatus;
  reply?: QuestionReply;
  followups?: { richContent?: string; content: string; time: string; attachments: File[]; reply?: QuestionReply }[];
}

function sampleFile(name: string, content: string) { return new File([content], name, { type: 'text/plain' }); }

const ipSample = { regulationId: 'snapshot-1', country: '越南', number: 'TCVN 4255', version: '2025',
  clause: '', author: '林悦', userId: 'demo' };

export const demoQuestions: RegulationQuestion[] = [
  {
    ...ipSample, id: 'ip-seal-review', status: '已回复', created: '2026-12-10T09:20:00+08:00',
    title: '喷淋前后的外壳接缝和线束入口，应怎样留存对照记录？',
    content: `<p>我们在整理控制器样件 A-03 的试验记录。现有照片能看到上盖，但线束入口被支架遮挡，拆盖后的观察记录也没有对应的照片编号。</p><p><strong>想确认：</strong>怎样安排拍摄位置和记录字段，方便复核人员对照同一个部位？</p><figure><img src="${sampleDiagram}" alt="样件 A-03 的上盖接缝与线束入口位置示意图"><figcaption>图 1　当前记录涉及的两个观察位置</figcaption></figure>`,
    attachments: [new File(['\uFEFF样件,观察位置,试验前,试验后\r\nA-03,上盖接缝,P01,P03\r\nA-03,线束入口,P02,待补拍'], '样件观察记录.csv', {type:'text/csv;charset=utf-8'})],
    reply: {
      time: '2026-12-10 14:30', hours: 1.5,
      content: '建议按观察位置成对编号，将样件编号、拍摄方向和照片编号写在同一行。拆盖后的观察另起一行记录。',
      get richContent() { return `<p>${this.content}</p><figure><img src="${reviewDiagram}" alt="复核人员建议补拍的接缝及接口近景"><figcaption>图 2　补拍时保留相同方向，便于前后对照</figcaption></figure><p><strong>复核要点：</strong>线束入口被遮挡时，补拍侧视近景，并在记录中注明观察限制。</p>`; },
      attachments: [sampleFile('照片复核清单.txt', '样件 A-03 照片复核清单\n□ 接缝前后照片方向一致\n□ 线束入口近景可辨认\n□ 拆盖观察记录关联照片编号')],
    },
  },
  { ...ipSample, id: 'ip-connector', status: '待回复', created: '2026-12-09', title: '带防尘盖的连接器，应如何记录送检状态？',
    content: '同一外壳有连接线束和加装防尘盖两种配置。送检记录中需要分别标注哪些装配信息？', attachments: [] },
  { ...ipSample, id: 'ip-label', status: '已撤回', created: '2026-12-08', title: '样件更换上盖后，原有照片如何标注？',
    content: '准备补充更换前后的样件编号和照片，再提交完整记录。', attachments: [] },
  {
    id: 'demo-pending-thermal', regulationId: sourceDetailId, number: 'SAE J2945/1',
    country: 'SAE', version: '2020', clause: '3.1', title: '环境温度应如何记录？',
    content: '请确认试验过程中是否需要连续记录环境温度。', attachments: [],
    status: '待回复', author: 'yuadmin', userId: 'demo', created: '2026-12-04',
  },
  {
    id: '1462035684327424', regulationId: sourceDetailId, number: 'SAE J2945/1',
    country: 'SAE', version: '2020', clause: '5.2', title: '主管部门报告时限如何确定？',
    content: '关于条款中“应及时向主管部门报告”的理解，希望确认具体时限要求与适用产品范围。',
    attachments: [], status: '已撤回', author: 'yuadmin', userId: 'demo', created: '2026-12-02',
  },
  {
    followups: [{ time: '2026-12-03 11:20', content: '补充的记录是否足够？', attachments: [sampleFile('补充记录.txt', '温度范围 21–25 ℃。')], reply: {time: '2026-12-03 14:00', hours: 0.5, content: '记录已完整。', attachments: [sampleFile('复核意见.txt', '温度范围已标明。')]}}],
    id: '1461098319233024', regulationId: sourceDetailId, number: 'SAE J2945/1',
    country: '澳大利亚', version: '2020', clause: '4.1', title: '测试报告的环境条件是否完整？',
    content: '上传了一份测试报告，请帮忙核对其中数据与条款要求是否一致。',
    attachments: [sampleFile('测试条件.txt', '试验环境温度为 23 ℃。')], status: '已回复', author: 'yuadmin', userId: 'demo', created: '2026-12-01',
    reply: { time: '2026-12-03 10:24', hours: 2.5, attachments: [sampleFile('核对意见.txt', '请补充温度范围。')], content: '经核对，报告数据与条款要求一致。其中第 3 节测试条件需补充环境温度范围，建议按标准附录 A 执行。' },
  },
  {
    id: '1460034189885440', regulationId: sourceDetailId, number: 'SAE J2945/1',
    country: 'JNCAP', version: '2020', clause: '7.3', title: '出口车型的适用范围如何判定？',
    content: '想了解该条款对出口车型是否同样适用，以及如何判定合规性。',
    attachments: [], status: '已回复', author: 'yuadmin', userId: 'demo', created: '2026-07-08',
    reply: { time: '2026-07-10 14:00', hours: 1, content: '该条款对出口车型同样适用。合规判定需结合目标市场法规要求，建议逐项比对后形成符合性说明。' },
  },
];

function openQuestions() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('legal-library-questions', 2);
    request.onupgradeneeded = (event) => {
      if (event.oldVersion === 1) {
        const records = request.transaction!.objectStore('questions').openCursor();
        records.onsuccess = () => {
          const cursor = records.result;
          if (!cursor) return;
          if (cursor.value.title?.trim() === '测试答疑') cursor.delete();
          cursor.continue();
        };
        return;
      }
      const questions = request.result.createObjectStore('questions', { keyPath: 'id', autoIncrement: false });
      questions.createIndex('user-regulation', ['userId', 'regulationId']);
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

// Store the question and its files in the same transaction so a failed write leaves no partial record.
export async function saveRegulationQuestion(user: { id: string; name: string }, question: NewRegulationQuestion) {
  const db = await openQuestions();
  try {
    const entry: RegulationQuestion = {
      ...question,
      id: crypto.randomUUID(),
      userId: user.id,
      author: user.name,
      created: new Date().toISOString(),
      status: '待回复',
    };
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('questions', 'readwrite');
      transaction.objectStore('questions').add(entry);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export type QuestionEditable = Pick<RegulationQuestion,
  'status' | 'title' | 'clause' | 'content' | 'attachments' | 'country' | 'regulationId' | 'number' | 'version'>;

/** Apply a partial update in one read-modify-write transaction. */
export async function updateRegulationQuestion(id: string, patch: Partial<QuestionEditable>, followup?: NonNullable<RegulationQuestion['followups']>[number]) {
  const userId = useAuthStore().currentUser?.id;
  const demo = demoQuestions.find(q => q.id === id);
  const storageId = demo ? userId + ':' + id : id;
  const db = await openQuestions();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('questions', 'readwrite');
      const store = transaction.objectStore('questions');
      const request = store.get(storageId);
      request.onsuccess = () => {
        const current: RegulationQuestion | undefined = request.result ?? demo;
        if (!current || !userId || (!demo && current.userId !== userId)) {
          reject(new Error('Question not found'));
          return;
        }
        store.put({ ...current, ...patch, ...(demo && { id: storageId, userId }), ...(followup && { followups: [...current.followups ?? [], followup] }) });
      };
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

/** Resolve a question by id from demo data first, then from local storage. */
export async function getRegulationQuestion(id: string): Promise<RegulationQuestion | undefined> {
  const demo = demoQuestions.find((question) => question.id === id);
  const storageId = demo ? useAuthStore().currentUser?.id + ':' + id : id;
  const db = await openQuestions();
  try {
    return await new Promise<RegulationQuestion | undefined>((resolve, reject) => {
      const request = db.transaction('questions').objectStore('questions').get(storageId);
      request.onsuccess = () => {
        const saved: RegulationQuestion | undefined = request.result;
        const account = useAuthStore().currentUser?.id;
        resolve(saved && account && (saved.userId === account || saved.visibleTo?.includes(account)) ? { ...saved, id } : demo);
      };
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function loadRegulationQuestions(userId: string, regulationId?: string) {
  const db = await openQuestions();
  let saved: RegulationQuestion[];
  try {
    saved = await new Promise<RegulationQuestion[]>((resolve, reject) => {
      const store = db.transaction('questions').objectStore('questions');
      // The local account can read its own records and records explicitly shared with it.
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result as RegulationQuestion[]);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
  const demos = demoQuestions.filter(question => !regulationId || question.regulationId === regulationId);
  const records = new Map(demos.map(q => [q.id, q]));
  for (const q of saved) {
    if (q.userId !== userId && !q.visibleTo?.includes(userId)) continue;
    if (regulationId && q.regulationId !== regulationId) continue;
    const id = q.id.startsWith(userId + ':') ? q.id.slice(userId.length + 1) : q.id;
    records.set(id, { ...q, id });
  }
  return [...records.values()].sort((a, b) => b.created.localeCompare(a.created));
}
