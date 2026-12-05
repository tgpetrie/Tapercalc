import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/dexie/') || id.includes('/node_modules/@supabase/')) {
            return 'storage';
          }
          if (id.endsWith('/src/data/resources.js') || id.endsWith('/src/compass/symptomExercises.js')) {
            return 'resources';
          }
          if (id.endsWith('/src/compass/ClinicalGuide.jsx') || id.endsWith('/src/compass/clinicalGuides.js')) {
            return 'clinical-guides';
          }
        },
      },
    },
  },
});
