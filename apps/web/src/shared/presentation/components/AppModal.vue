<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/presentation/components/ui/dialog'

const open = defineModel<boolean>('open', { required: true })

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    class?: HTMLAttributes['class']
    showCloseButton?: boolean
  }>(),
  {
    showCloseButton: true,
  },
)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      :class="cn('sm:max-w-lg', props.class)"
      :show-close-button="showCloseButton"
    >
      <DialogHeader v-if="title || $slots.title">
        <DialogTitle>
          <slot name="title">{{ title }}</slot>
        </DialogTitle>
        <DialogDescription v-if="description || $slots.description">
          <slot name="description">{{ description }}</slot>
        </DialogDescription>
      </DialogHeader>

      <div v-if="$slots.default" class="min-h-0">
        <slot />
      </div>

      <DialogFooter v-if="$slots.footer">
        <slot name="footer" />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
