<script setup lang="ts">
// Where someone is right now, in words: a person card's status line and a direct chat's header say it the same way.
const props = defineProps<{ userId: string }>();

const { me } = useWorkspace();
const { user, status, idleFor, callWith } = useWorkspaceUser(() => props.userId);
const { name: partnerName } = useWorkspaceUser(callWith);
</script>

<template>
  <template v-if="status === 'active'">Çevrimiçi</template>
  <template v-else-if="status === 'call'">{{ callWith === me?.auth_user_id ? "Seninle görüşmede" : `${partnerName || "Biriyle"} ile görüşmede` }}</template>
  <template v-else-if="status === 'idle'">Boşta {{ idleFor }}</template>
  <span v-else-if="user?.last_seen_at"><NuxtTime locale="tr-TR" :datetime="user.last_seen_at" relative /> görüldü</span>
  <template v-else>Çevrimdışı</template>
</template>
