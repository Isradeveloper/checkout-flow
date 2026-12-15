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
    /** When true, Escape and outside interactions cannot dismiss the modal. */
    preventClose?: boolean
  }>(),
  {
    showCloseButton: true,
    preventClose: false,
  },
)

function onEscapeKeyDown(event: Event) {
  if (props.preventClose) event.preventDefault()
}

function onInteractOutside(event: Event) {
  if (props.preventClose) event.preventDefault()
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      :class="
        cn(
          'flex max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[min(90dvh,42rem)] sm:max-w-lg',
          props.class,
        )
      "
      :show-close-button="showCloseButton && !preventClose"
      @escape-key-down="onEscapeKeyDown"
      @interact-outside="onInteractOutside"
    >
      <DialogHeader
        v-if="title || $slots.title"
        class="shrink-0 border-b border-border/80 bg-muted/40 px-4 py-3 pr-12 text-left sm:py-4"
      >
        <DialogTitle class="text-base font-semibold tracking-tight sm:text-lg">
          <slot name="title">{{ title }}</slot>
        </DialogTitle>
        <DialogDescription
          v-if="description || $slots.description"
          class="mt-1 text-sm leading-relaxed"
        >
          <slot name="description">{{ description }}</slot>
        </DialogDescription>
      </DialogHeader>

      <div v-if="$slots.default" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <slot />
      </div>

      <DialogFooter
        v-if="$slots.footer"
        class="mx-0 mb-0 shrink-0 rounded-none border-t bg-muted/50 p-3 sm:p-4"
      >
        <slot name="footer" />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
