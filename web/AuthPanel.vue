<script setup lang="ts">
import { ref } from 'vue';
import { api } from './api';
import { copy } from './copy';
/** `isNew` is true only when this sign-in created the account, so the first-time tour runs once per account. */
const emit = defineEmits<{ signedIn: [user: string, isNew: boolean] }>();
const mode = ref<'register' | 'login'>('login'),
  email = ref(''),
  password = ref(''),
  error = ref(''),
  busy = ref(false);
async function submit() {
  busy.value = true;
  error.value = '';
  try {
    const result = await api<{ user: string }>(`/auth/${mode.value}`, { email: email.value, password: password.value });
    emit('signedIn', result.user, mode.value === 'register');
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="panel request-panel auth-panel">
    <div class="panel-heading">
      <div>
        <h1>{{ mode === 'register' ? copy.auth.registerTitle : copy.auth.loginTitle }}</h1>
        <p>{{ mode === 'register' ? copy.auth.registerIntro : copy.auth.loginIntro }}</p>
      </div>
    </div>
    <form @submit.prevent="submit">
      <label
        ><span>{{ copy.auth.email }}</span
        ><input
          id="auth-email"
          v-model="email"
          type="email"
          autocomplete="email"
          required
          maxlength="254"
          :placeholder="copy.auth.emailPlaceholder"
      /></label>
      <label
        ><span>{{ copy.auth.password }}</span
        ><input
          id="auth-password"
          v-model="password"
          type="password"
          :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
          :minlength="mode === 'register' ? 10 : 1"
          maxlength="128"
          required
      /></label>
      <p v-if="mode === 'register'" class="form-hint">{{ copy.auth.passwordHint }}</p>
      <p v-if="error" role="alert" class="notice error">{{ error }}</p>
      <button class="request-button" :disabled="busy">
        {{ busy ? copy.auth.wait : mode === 'register' ? copy.auth.register : copy.auth.login }}
        <span aria-hidden="true">→</span>
      </button>
    </form>
    <button
      class="text-button"
      type="button"
      :disabled="busy"
      @click="
        mode = mode === 'register' ? 'login' : 'register';
        error = '';
      "
    >
      {{ mode === 'register' ? copy.auth.toLogin : copy.auth.toRegister }}
    </button>
  </section>
</template>
