<template>
  <SidebarMenu />
  <router-view />
</template>

<script setup>
import { onMounted, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import SidebarMenu from "./components/SidebarMenu.vue";
import { sesionActiva } from "./client/UserClient.js";
import { heartbeatFachada } from "./client/TraceClient.js";

const route = useRoute();
let timer = null;

onMounted(() => {
  timer = setInterval(async () => {
    try {
      if (route.meta?.requiresAuth && sesionActiva()) {
        await heartbeatFachada();
      }
    } catch {}
  }, 120000); // cada 2 min
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>