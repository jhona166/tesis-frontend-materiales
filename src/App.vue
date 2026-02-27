<template>
  <!-- ✅ Menú global -->
  <SidebarMenu />

  <!-- Pantallas -->
  <router-view />

</template>

<script setup>
import SidebarMenu from "./components/SidebarMenu.vue";
</script>
