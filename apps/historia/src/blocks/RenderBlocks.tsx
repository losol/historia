import type React from 'react';
import { ArchiveBlock } from '@/blocks/ArchiveBlock/Component';
import { ContentBlock } from '@/blocks/Content/Component';
import { FormBlock } from '@/blocks/Form/Component';
import { HappeningsBlock } from '@/blocks/Happenings/Component';
import { ImageBlock } from '@/blocks/Image/Component';
import { InstructionBlock } from '@/blocks/InstructionBlock/Component';
import { InstructionSectionBlock } from '@/blocks/InstructionSection/Component';
import { ProductsBlock } from '@/blocks/Product';
import { QuestionBlock } from '@/blocks/Question/Component';
import { ResourcesBlock } from '@/blocks/ResourcesBlock/Component';

// biome-ignore lint/suspicious/noExplicitAny: block registry holds components with differing prop types
const blockComponents: Record<string, React.FC<any>> = {
  archive: ArchiveBlock,
  content: ContentBlock,
  formBlock: FormBlock,
  happenings: HappeningsBlock,
  image: ImageBlock,
  instruction: InstructionBlock,
  instructionSection: InstructionSectionBlock,
  products: ProductsBlock,
  question: QuestionBlock,
  resources: ResourcesBlock,
};

// Define the type for block keys
type BlockType = keyof typeof blockComponents;

// The fields RenderBlocks reads itself. Payload's block types carry more, which are
// passed through to the block component as props.
type Block = {
  blockType: BlockType;
  id?: string | null;
  disableInnerContainer?: boolean;
};

export const RenderBlocks: React.FC<{
  blocks: Block[];
  /** The page's locale, for blocks that fetch or label content themselves. */
  locale: string;
}> = (props) => {
  const { blocks, locale } = props;

  if (blocks && blocks.length > 0) {
    return (
      <>
        {blocks.map((block) => {
          const { blockType } = block;

          if (blockType in blockComponents) {
            const BlockComponent = blockComponents[blockType as BlockType];

            if (BlockComponent) {
              return (
                <div className="my-8" key={block.id}>
                  <BlockComponent {...block} locale={locale} disableInnerContainer={true} />
                </div>
              );
            }
          }
          return null;
        })}
      </>
    );
  }
  return null;
};
