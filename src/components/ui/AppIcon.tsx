import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, TextStyle } from 'react-native';

interface AppIconProps {
  sfSymbol: string;
  ionicon?: keyof typeof Ionicons.glyphMap;
  size?: number;
  color: string;
  weight?: string;
  style?: StyleProp<TextStyle>;
}

const SF_TO_IONICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  'folder.fill': 'folder',
  folder: 'folder-outline',
  'clock.fill': 'time',
  clock: 'time-outline',
  'star.fill': 'star',
  star: 'star-outline',
  plus: 'add',
  magnifyingglass: 'search',
  'xmark.circle.fill': 'close-circle',
  'info.circle': 'information-circle-outline',
  'square.and.arrow.up': 'share-outline',
  'chevron.left': 'chevron-back',
  'chevron.right': 'chevron-forward',
  'chevron.up': 'chevron-up',
  'chevron.down': 'chevron-down',
  'doc.richtext.fill': 'document-text',
  'doc.text.fill': 'document-text',
  'doc.plaintext.fill': 'document-text',
  'doc.plaintext': 'document-outline',
  'doc.text': 'document-text-outline',
  'doc.richtext': 'document-text-outline',
  'doc.zipper': 'archive-outline',
  'photo.fill': 'image',
  skew: 'shapes',
  'tablecells.fill': 'grid',
  tablecells: 'grid-outline',
  'play.rectangle.fill': 'easel',
  'book.fill': 'book',
  'chevron.left.forwardslash.chevron.right': 'code-slash',
  'square.grid.2x2': 'apps-outline',
  'list.bullet.rectangle': 'list',
  'doc.text.magnifyingglass': 'document-text-outline',
  'eye.fill': 'eye',
  'textformat.size': 'text',
  'sun.max.fill': 'sunny',
  'moon.fill': 'moon',
  'arrow.up.left.and.arrow.down.right': 'expand-outline',
  film: 'videocam',
  'play.rectangle': 'videocam-outline',
  'doc.on.doc': 'copy-outline',
};

export function AppIcon({
  sfSymbol,
  ionicon,
  size = 20,
  color,
  style,
}: AppIconProps) {
  const iconName = ionicon ?? SF_TO_IONICON[sfSymbol] ?? 'document-outline';
  return <Ionicons name={iconName} size={size} color={color} style={style} />;
}
