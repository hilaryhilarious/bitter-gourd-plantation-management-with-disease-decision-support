
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Image, Text, View, Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { useAnalysisLanguage } from '../../gourdian/analysisLanguage';
import { usePlantations } from '../../gourdian/plantations';
import { api, errorMessage } from '../../gourdian/api';
import {
  Button, Card, C, ErrorNote, Heading,
  PlantationSelect, Screen, s,
} from '../../gourdian/ui';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 20_000_000;

const ALLOWED_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

function AnalysisContent() {
  const p = usePlantations();
  const {language, t} = useAnalysisLanguage();

  const [image, setImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function accept(asset: ImagePicker.ImagePickerAsset) {
    setImage(null);
    setError('');

    if (!asset.uri) {
      setError('The selected image could not be opened.');
      return;
    }

    if (
      !Number.isFinite(asset.width) ||
      !Number.isFinite(asset.height) ||
      asset.width <= 0 ||
      asset.height <= 0
    ) {
      setError('The image dimensions could not be verified.');
      return;
    }

    if (asset.width * asset.height > MAX_PIXELS) {
      setError('Select an image no larger than 20 megapixels.');
      return;
    }

    if (
      asset.fileSize != null &&
      asset.fileSize > MAX_BYTES
    ) {
      setError('Select an image no larger than 10 MB.');
      return;
    }

    const mime = asset.mimeType;

    if (mime && !ALLOWED_MIME.includes(mime)) {
      setError('Select a JPEG, PNG, or WebP image.');
      return;
    }

    if (!mime) {
      const ext = asset.fileName
        ?.split('.')
        .pop()
        ?.toLowerCase();

      if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) {
        setError(
          'The image format could not be verified. ' +
          'Choose a JPEG, PNG, or WebP image.'
        );
        return;
      }
    }

    setImage(asset);
  }

  useEffect(() => {
    let live = true;

    ImagePicker.getPendingResultAsync()
      .then((result) => {
        if (
          live &&
          result &&
          'assets' in result &&
          !result.canceled &&
          result.assets?.[0]
        ) {
          accept(result.assets[0]);
        }
      })
      .catch(() => {});

    return () => {
      live = false;
    };
  }, []);

  async function choose(camera: boolean) {
    if (busy) return;

    setError('');

    try {
      if (camera) {
        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            'Camera permission required',
            'Allow camera access in your device settings ' +
            'to take a leaf photo.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Open Settings',
                onPress: () => {
                  void Linking.openSettings();
                },
              },
            ]
          );
          return;
        }
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
        exif: false,
      };

      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets?.[0]) {
        accept(result.assets[0]);
      }
    } catch {
      setError(
        camera
          ? 'The camera could not open. Check device permissions.'
          : 'The image gallery could not open.'
      );
    }
  }

  async function submit() {
    if (!image || !p.selected || busy) return;

    setBusy(true);
    setError('');

    const plantation = p.selected;

    try {
      let mime = image.mimeType;

      if (!mime) {
        const ext = image.fileName
          ?.split('.')
          .pop()
          ?.toLowerCase();

        mime =
          ext === 'png'
            ? 'image/png'
            : ext === 'webp'
              ? 'image/webp'
              : 'image/jpeg';
      }

      const name =
        mime === 'image/png'
          ? 'leaf.png'
          : mime === 'image/webp'
            ? 'leaf.webp'
            : 'leaf.jpg';

      const form = new FormData();

      form.append(
        'image',
        {
          uri: image.uri,
          name,
          type: mime,
        } as unknown as Blob
      );

      const { data } = await api.post(
        `plantations/${plantation}/classifications`,
        form,
        {
          timeout: 90000,
          params: {lang: language},
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (!data?.data?.id) {
        throw new Error(
          'The server did not return a saved classification.'
        );
      }

      p.changed();
      setImage(null);

      router.push({
        pathname: '/record',
        params: {
          kind: 'classifications',
          id: String(data.data.id),
          plantation,
        },
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Heading
        title={t("Analyze a leaf", "Suriin ang dahon")}
        subtitle={t("Capture or select one clear bitter-gourd leaf image.", "Kumuha o pumili ng malinaw na larawan ng isang dahon ng ampalaya.")}
      />

      <PlantationSelect disabled={busy} />
      <ErrorNote text={error} />

      <Card>
        {image ? (
          <Image
            source={{ uri: image.uri }}
            style={{
              width: '100%',
              height: 230,
              borderRadius: 6,
            }}
            resizeMode="contain"
            accessibilityLabel="Selected leaf image preview"
          />
        ) : (
          <View
            style={{
              height: 190,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: C.soft,
              borderRadius: 6,
              padding: 22,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                color: C.muted,
                textAlign: 'center',
                lineHeight: 23,
              }}
            >
              Your selected leaf photo will appear here.
            </Text>
          </View>
        )}

        <Text
          style={[
            s.hint,
            { textAlign: 'center', marginTop: 12 },
          ]}
        >
          Use a clear, well-lit photo of one leaf.
        </Text>

        {image && (
          <Button
            title="Remove selected image"
            secondary
            disabled={busy}
            onPress={() => {
              setImage(null);
              setError('');
            }}
          />
        )}
      </Card>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Button
            title={image ? t('Retake photo', 'Kumuha ulit') : t('Take photo', 'Kumuha ng larawan')}
            icon="camera"
            secondary
            disabled={busy || !p.selected}
            onPress={() => void choose(true)}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Button
            title={t("Choose image", "Pumili ng larawan")}
            icon="photo"
            secondary
            disabled={busy || !p.selected}
            onPress={() => void choose(false)}
          />
        </View>
      </View>

      <Text
        style={[
          s.hint,
          { textAlign: 'center', marginBottom: 16 },
        ]}
      >
        JPEG / PNG / WebP - Up to 10 MB
      </Text>

      <Button
        title={busy ? t('Analyzing and saving...', 'Sinusuri at sine-save...') : t('Analyze image', 'Suriin ang larawan')}
        disabled={busy || !image || !p.selected}
        onPress={() => void submit()}
      />

      {busy && (
        <Text
          accessibilityLiveRegion="polite"
          style={s.hint}
        >
          Processing can take a moment. Keep the app open.
        </Text>
      )}

      <Button
        title="View analysis history"
        secondary
        disabled={busy}
        onPress={() =>
          router.push({
            pathname: '/(tabs)/records',
            params: { kind: 'classifications' },
          })
        }
      />
    </Screen>
  );
}

export default function Analysis() {
  const p = usePlantations();

  return <AnalysisContent key={p.selected} />;
}
