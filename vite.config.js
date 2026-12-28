import { defineConfig } from 'vite';

// Relative URLs keep the same build portable under a project subdirectory.
export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      output: {
        // Cache the library separately from the changing flower shaders.
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js/ },
            { name: 'three-webgl', test: /three[\\/]build[\\/]three\.module\.js/ },
          ],
        },
      },
    },
  },
});
