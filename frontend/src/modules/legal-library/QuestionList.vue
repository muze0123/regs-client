<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../auth/stores/auth';
import { Message } from '@arco-design/web-vue';
import ConfirmDialog from '../../shared/components/ConfirmDialog.vue';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import { updateRegulationQuestion, type RegulationQuestion, type QuestionStatus } from './questions';

const auth = useAuthStore();
const props = defineProps<{ questions: RegulationQuestion[]; global?: boolean }>();
const emit = defineEmits<{ withdraw: [id: string] }>();
const route = useRoute();
const router = useRouter();
const questionDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
const statusAction: Record<QuestionStatus, string> = { '待回复': '撤回', '已回复': '追问', '已撤回': '编辑', '回复中': '' };
const regulationQuestions = computed(() => props.questions.map((question) => ({
  ...question,
  created: questionDate.format(new Date(question.created)),
  action: question.userId === 'demo' || question.userId === auth.currentUser?.id ? statusAction[question.status] : '',
})));
const removal = shallowRef<RegulationQuestion>();
const removing = ref(false);

function questionQuery(question: RegulationQuestion) {
  return { id: question.regulationId, version: question.version, tab: 'qa', from: props.global ? 'qa' : route.query.from, qid: question.id };
}

function openDetail(question: RegulationQuestion) {
  void router.push({ name: 'legal-question-detail', query: questionQuery(question) });
}

function actQuestion(question: RegulationQuestion) {
  if (question.status === '待回复') {
    removal.value = question;
    return;
  }
  if (question.status === '已撤回') {
    void router.push({ name: 'legal-question-edit', query: questionQuery(question) });
    return;
  }
  openDetail(question);
}

async function confirmRemoval() {
  const question = removal.value;
  if (!question || removing.value) return;
  removing.value = true;
  try {
    await updateRegulationQuestion(question.id, { status: '已撤回' });
    emit('withdraw', question.id);
    Message.success('撤回成功');
    removal.value = undefined;
  } catch {
    Message.error('撤回失败，请重试');
  } finally {
    removing.value = false;
  }
}

</script>
<template>
<ul v-if="regulationQuestions.length" class="question-list" aria-label="法规答疑列表">
            <li v-for="question in regulationQuestions" :key="question.id" class="question-row" role="link" tabindex="0"
              :aria-label="'查看答疑 ' + question.title" @click="openDetail(question)" @keydown.enter.self="openDetail(question)" @keydown.space.self.prevent="openDetail(question)">
              <div class="question-main">
                <div class="question-heading">
                  <span class="question-mark" aria-hidden="true">Q</span>
                  <h2>{{ question.title }}</h2>
                  <a-tag :color="question.status === '已回复' ? 'arcoblue' : question.status === '已撤回' ? 'gray' : 'orange'">{{ question.status }}</a-tag>
                </div>
                <dl class="question-meta">
                  <div><dt>法规编号</dt><dd>{{ question.number }}</dd></div>
                  <div><dt>国家/组织</dt><dd>{{ question.country }}</dd></div>
                  <div><dt>条款号</dt><dd>{{ question.clause || '—' }}</dd></div>
                  <div><dt>创建时间</dt><dd>{{ question.created }}</dd></div>
                  <div><dt>追问</dt><dd>{{ question.followups?.length ?? 0 }}</dd></div>
                  <div><dt>提问人</dt><dd>{{ question.author }}</dd></div>
                </dl>
              </div>
              <a-button v-if="question.action" type="text" class="question-action" :aria-label="question.action + ' ' + question.title"
                @click.stop="actQuestion(question)">{{ question.action }}</a-button>
            </li>
          </ul>
          <AppEmpty v-else class="question-empty" description="暂无答疑" />
    <ConfirmDialog :visible="Boolean(removal)" title="确定撤回此答疑吗" ok-text="确定"
      :busy="removing" @update:visible="removal = undefined" @confirm="confirmRemoval" />
</template>
<style scoped src="./recordList.css"></style>
