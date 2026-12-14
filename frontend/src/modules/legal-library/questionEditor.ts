import type { Ref, ShallowRef } from 'vue';
import { i18nChangeLanguage, type IDomEditor } from '@wangeditor/editor';
import { Message } from '@arco-design/web-vue';

export function questionEditor(placeholder: string, editor: ShallowRef<IDomEditor | undefined>, pendingImages: Ref<number>) {
  i18nChangeLanguage('zh-CN');
  const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
  const maxImageBytes = 2 * 1024 * 1024;
  async function uploadImage(file: File, insert: (src: string, alt: string, href: string) => void) {
    if (!imageTypes.includes(file.type)) {
      Message.error('请选择 PNG、JPG、GIF 或 WebP 图片');
      return;
    }
    if (file.size > maxImageBytes) {
      Message.error('图片大小不能超过 2 MB');
      return;
    }
    const instance = editor.value;
    if (!instance || instance.isDestroyed) return;
    pendingImages.value++;
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.onabort = () => reject(new Error('Image read cancelled'));
        reader.readAsDataURL(file);
      });
      if (instance === editor.value && !instance.isDestroyed) insert(url, file.name, '');
    } catch {
      if (!instance.isDestroyed) Message.error('图片读取失败，请重试');
    } finally {
      pendingImages.value--;
    }
  }
  function checkImage(src: string, _alt: string, href: string) {
    const webUrl = /^https?:\/\/[^\s]+$/i;
    if (href && !webUrl.test(href)) return '请输入以 http:// 或 https:// 开头的链接';
    const inlineImage = /^data:image\/(png|jpeg|gif|webp);base64,/i;
    return webUrl.test(src) || inlineImage.test(src) || '请输入以 http:// 或 https:// 开头的图片地址';
  }
  const editorConfig = {
    placeholder,
    autoFocus: false,
    MENU_CONF: {
      insertImage: { checkImage },
      editImage: { checkImage },
      uploadImage: {
        allowedFileTypes: imageTypes,
        maxFileSize: maxImageBytes,
        base64LimitSize: 0,
        customUpload: uploadImage,
        onFailed: () => Message.error('图片上传失败，请重试'),
        onError: () => Message.error('图片读取失败，请检查格式和大小'),
      },
    },
  };
  const toolbarConfig = {
    toolbarKeys: [
      'fontFamily', 'fontSize', 'bold', 'italic', 'underline', 'through', 'color', 'bgColor',
      'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyJustify', 'bulletedList', 'numberedList',
      'indent', 'delIndent', 'insertLink', 'unLink', 'insertImage', 'uploadImage', 'insertTable', 'undo', 'redo',
    ],
  };
  return { editorConfig, toolbarConfig };
}
