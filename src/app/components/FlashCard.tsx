import type { MouseEvent, ReactNode } from 'react';
import { motion } from 'motion/react';

// Thẻ hai mặt. Ý tưởng lật bằng lò xo lấy từ React Bits FlipCard (https://www.reactbits.dev),
// viết gọn lại cho màn ôn thẻ: hai mặt chồng cùng một ô lưới nên chiều cao không nhảy khi lật.
export function FlashCard({
  front,
  back,
  flipped,
  onFlip,
}: {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  onFlip: () => void;
}) {
  function handleClick(e: MouseEvent) {
    // Bấm nút nghe phát âm thì không lật thẻ
    if (!(e.target as HTMLElement).closest('button')) onFlip();
  }

  return (
    <div className="cursor-pointer [perspective:1200px]" onClick={handleClick}>
      <motion.div
        className="grid [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 170, damping: 22 }}
      >
        <Face hidden={flipped}>{front}</Face>
        <Face hidden={!flipped} back>
          {back}
        </Face>
      </motion.div>
    </div>
  );
}

function Face({ hidden, back = false, children }: { hidden: boolean; back?: boolean; children: ReactNode }) {
  // Mặt đang úp không nhận focus và không được trình đọc màn hình đọc
  const off = hidden ? { inert: '' } : {};
  return (
    <div
      {...off}
      aria-hidden={hidden}
      className={`col-start-1 row-start-1 flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-border p-6 text-center [backface-visibility:hidden] ${
        back ? 'bg-accent [transform:rotateY(180deg)]' : 'bg-card'
      }`}
    >
      {children}
    </div>
  );
}
