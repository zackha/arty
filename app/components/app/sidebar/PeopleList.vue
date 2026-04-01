<script setup lang="ts">
defineEmits<{
  (e: "open-ticket"): void;
}>();

const departments = [
  {
    name: "Ürün",
    users: [
      { id: "u1", name: "Selin Kaya", title: "Product Manager", online: true, role: "manager", openedTickets: 34, closedTickets: 29 },
      { id: "u2", name: "Ozan Yılmaz", title: "Product Designer", online: false, role: "staff", openedTickets: 12, closedTickets: 9 },
      { id: "u3", name: "Derya Öz", title: "UX Researcher", online: true, role: "staff", openedTickets: 8, closedTickets: 7 },
    ],
  },
  {
    name: "Yazılım",
    users: [
      { id: "u4", name: "Ece Demir", title: "Frontend Developer", online: true, role: "staff", openedTickets: 26, closedTickets: 21 },
      { id: "u5", name: "Mert Aslan", title: "Backend Developer", online: false, role: "staff", openedTickets: 19, closedTickets: 16 },
    ],
  },
  {
    name: "Operasyon",
    users: [{ id: "u7", name: "Ayşe Çetin", title: "Operations Lead", online: true, role: "manager", openedTickets: 41, closedTickets: 37 }],
  },
] as const;

const users = computed<SidebarUser[]>(() =>
  departments
    .flatMap((department) => department.users.map((user) => ({ ...user, departmentName: department.name })))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "tr")),
);
</script>

<template>
  <div class="space-y-1">
    <AppSidebarPersonCard v-for="user in users" :key="user.id" :user="user" @open-ticket="$emit('open-ticket')" />
  </div>
</template>
