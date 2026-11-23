import { manipulateAsync, SaveFormat } from 'expo-image-manipulator'
import { t } from '@/i18n'

/**
 * 증빙 사진을 Cloud Storage 대신 Firestore 문서에 직접 넣기 위한 변환기.
 *
 * Cloud Storage for Firebase 는 Blaze(종량제) 요금제를 요구하므로, Spark 요금제인
 * 이 프로젝트에서는 업로드가 storage/quota-exceeded 로 실패한다. 대신 이미지를
 * 압축해 data URI 로 만들어 Firestore 문서 필드에 저장한다. <Image> 는 data URI 를
 * 그대로 받으므로 화면 쪽 코드는 바뀌지 않는다.
 *
 * Firestore 문서 한도는 1,048,576 바이트다. 다른 필드와 오버헤드를 감안해
 * 이미지에는 700KB 까지만 허용하고, 넘으면 더 줄여가며 다시 시도한다.
 */
const MAX_BASE64_BYTES = 700_000

const STEPS: { width: number; compress: number }[] = [
  { width: 1000, compress: 0.6 },
  { width: 800, compress: 0.5 },
  { width: 640, compress: 0.4 },
  { width: 480, compress: 0.3 },
]

export async function toCompressedDataUri(uri: string): Promise<string> {
  let produced = false

  for (const step of STEPS) {
    const result = await manipulateAsync(
      uri,
      [{ resize: { width: step.width } }],
      { compress: step.compress, format: SaveFormat.JPEG, base64: true },
    )
    if (!result.base64) continue
    produced = true
    if (result.base64.length <= MAX_BASE64_BYTES) {
      return `data:image/jpeg;base64,${result.base64}`
    }
  }

  throw new Error(
    produced
      ? t('payment.imageTooLarge')
      : t('payment.imageFailed'),
  )
}
