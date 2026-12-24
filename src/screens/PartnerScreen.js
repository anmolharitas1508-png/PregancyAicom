import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Share,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import HealthInput from '../components/health/HealthInput';
import HealthTrackerLayout from '../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../components/health/healthStyles';
import {newIdempotencyKey} from '../services/api/idempotency';
import {parseServerTime} from '../services/api/kickService';
import {
  cancelPartnerInvite,
  createPartnerInvite,
  getPartner,
  joinPartner,
  leavePartner,
  PARTNER_CODE_MAX_LENGTH,
  PARTNER_POLL_INTERVAL_MS,
  previewPartnerCode,
  refreshPartnerInviteCode,
  removePartner,
  setPartnerSharing,
} from '../services/api/partnerService';
import {useAppTheme} from '../state/ThemeContext';

const formatWhen = value => {
  const time = parseServerTime(value);
  return Number.isFinite(time)
    ? new Date(time).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';
};

const Button = ({title, onPress, disabled, secondary}) => {
  const styles = useHealthStyles();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{disabled: Boolean(disabled)}}
      disabled={disabled}
      onPress={onPress}
      style={[
        secondary ? styles.secondaryButton : styles.button,
        localStyles.button,
        disabled && styles.buttonDisabled,
      ]}>
      <Text style={secondary ? styles.secondaryButtonText : styles.buttonText}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const SharedList = ({titles}) => {
  const styles = useHealthStyles();
  return titles?.length ? (
    titles.map(title => (
      <Text key={title} style={[styles.infoText, localStyles.body]}>
        {`• ${title}`}
      </Text>
    ))
  ) : (
    <Text style={[styles.infoText, localStyles.body]}>
      Nothing is shared right now.
    </Text>
  );
};

// Me tab › Partner. What it shows follows `state` from GET /partner:
// none, invited, connected (this account shares) or joined (this account
// sees someone else's pregnancy).
const PartnerScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const [partner, setPartner] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);
  // Switches chosen before an invite exists; sent with the invite.
  const [draftSharing, setDraftSharing] = useState({});
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState(null); // {code, data, key}
  const [codeError, setCodeError] = useState('');
  const inviteKeyRef = useRef(null);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  // A change makes the answer of an earlier GET stale.
  const versionRef = useRef(0);

  const load = useCallback(async ({quiet = false} = {}) => {
    const version = versionRef.current;
    if (!quiet) {
      setLoadError(null);
    }
    try {
      const next = await getPartner();
      if (mountedRef.current && version === versionRef.current) {
        setPartner(next);
        setLoadError(null);
      }
    } catch (error) {
      if (mountedRef.current && !quiet) {
        setLoadError(error);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  // While a code is on screen, notice when the partner uses it.
  const waiting = partner?.state === 'invited';
  useEffect(() => {
    if (!waiting) {
      return undefined;
    }
    const timer = setInterval(() => {
      const visible =
        AppState.currentState !== 'background' &&
        navigation?.isFocused?.() !== false;
      if (visible && !busyRef.current) {
        load({quiet: true});
      }
    }, PARTNER_POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [waiting, load, navigation]);

  // Runs one change at a time; every change answers with the new state.
  const run = async (action, {onError, errorTitle} = {}) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    versionRef.current += 1;
    setBusy(true);
    try {
      const next = await action();
      if (mountedRef.current && next?.state) {
        setPartner(next);
      }
    } catch (error) {
      if (mountedRef.current) {
        const message = error?.message || 'Please try again.';
        if (onError) {
          onError(message);
        } else {
          Alert.alert(errorTitle || 'Something went wrong', message);
        }
        // e.g. 409: the state changed elsewhere.
        if (error?.status === 409) {
          load({quiet: true});
        }
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  };

  const confirm = (title, message, button, action) =>
    Alert.alert(title, message, [
      {text: 'Cancel', style: 'cancel'},
      {text: button, style: 'destructive', onPress: () => run(action)},
    ]);

  const invite = () => {
    // The same key until it works, so a retry never makes two invites.
    inviteKeyRef.current = inviteKeyRef.current || newIdempotencyKey();
    return run(
      async () => {
        const next = await createPartnerInvite(
          draftSharing,
          inviteKeyRef.current,
        );
        inviteKeyRef.current = null;
        setDraftSharing({});
        return next;
      },
      {errorTitle: 'Could not create the invite'},
    );
  };

  const shareCode = async () => {
    try {
      await Share.share({
        message: `Join me on PregnancyAico. Open Profile › Partner and enter this code: ${partner.invite.code}`,
      });
    } catch (error) {
      Alert.alert('Could not open sharing', error?.message || '');
    }
  };

  const checkCode = () => {
    const entered = code.trim();
    if (!entered) {
      setCodeError('Enter the code your partner sent you.');
      return;
    }
    setCodeError('');
    run(
      async () => {
        const data = await previewPartnerCode(entered);
        if (mountedRef.current) {
          setPreview({code: entered, data, key: newIdempotencyKey()});
        }
      },
      {onError: setCodeError},
    );
  };

  const join = () =>
    run(
      async () => {
        const next = await joinPartner(preview.code, preview.key);
        if (mountedRef.current) {
          setPreview(null);
          setCode('');
        }
        return next;
      },
      {onError: setCodeError},
    );

  const changeSharing = (item, shared) => {
    if (partner.state === 'none') {
      // Different switches make a different invite.
      inviteKeyRef.current = null;
      setDraftSharing(current => ({...current, [item.id]: shared}));
      return;
    }
    run(() => setPartnerSharing(item.id, shared), {
      errorTitle: 'Could not change sharing',
    });
  };

  const renderSharing = () =>
    partner.sharing?.length ? (
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>What your partner can see</Text>
        {partner.sharing.map(item => {
          const shared =
            partner.state === 'none'
              ? draftSharing[item.id] ?? item.shared
              : item.shared;
          return (
            <View key={item.id} style={localStyles.switchRow}>
              <View style={localStyles.switchCopy}>
                <Text style={styles.entryTitle}>{item.title}</Text>
                {item.detail ? (
                  <Text style={styles.entryDetails}>{item.detail}</Text>
                ) : null}
              </View>
              <Switch
                accessibilityLabel={item.title}
                disabled={busy}
                onValueChange={value => changeSharing(item, value)}
                trackColor={{false: colors.border, true: colors.pink}}
                value={shared}
              />
            </View>
          );
        })}
      </View>
    ) : null;

  const renderJoin = () => (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Have a code?</Text>
      {preview ? (
        <>
          <Text style={[styles.infoText, localStyles.body]}>
            {`${
              preview.data.inviter_name || 'Your partner'
            } wants to share their pregnancy with you. You will see:`}
          </Text>
          <SharedList titles={preview.data.shared} />
          <Button title="Join" disabled={busy} onPress={join} />
          <Button
            secondary
            title="Use another code"
            disabled={busy}
            onPress={() => {
              setPreview(null);
              setCodeError('');
            }}
          />
        </>
      ) : (
        <>
          <HealthInput
            label="Invite code"
            autoCapitalize="characters"
            maxLength={PARTNER_CODE_MAX_LENGTH}
            onChangeText={value => {
              setCode(value);
              setCodeError('');
            }}
            onSubmitEditing={checkCode}
            placeholder="For example K7QM4XPA"
            value={code}
          />
          <Button title="Check code" disabled={busy} onPress={checkCode} />
        </>
      )}
      {codeError ? (
        <Text
          accessibilityRole="alert"
          style={[localStyles.error, {color: colors.error}]}>
          {codeError}
        </Text>
      ) : null}
    </View>
  );

  const renderState = () => {
    if (partner.state === 'invited' && partner.invite) {
      return (
        <>
          <View style={[styles.card, localStyles.centered]}>
            <Text style={styles.sectionTitle}>Your invite code</Text>
            <Text
              selectable
              accessibilityLabel={`Invite code ${partner.invite.code
                .split('')
                .join(' ')}`}
              style={[localStyles.code, {color: colors.pink}]}>
              {partner.invite.code}
            </Text>
            <Text style={styles.infoText}>
              {`Waiting for your partner. Expires ${formatWhen(
                partner.invite.expires_at,
              )}.`}
            </Text>
          </View>
          <Button title="Share code" onPress={shareCode} />
          <Button
            secondary
            title="Get a new code"
            disabled={busy}
            onPress={() =>
              run(refreshPartnerInviteCode, {
                errorTitle: 'Could not get a new code',
              })
            }
          />
          <Button
            secondary
            title="Cancel invite"
            disabled={busy}
            onPress={() =>
              confirm(
                'Cancel this invite?',
                'The code stops working at once.',
                'Cancel invite',
                cancelPartnerInvite,
              )
            }
          />
          {renderSharing()}
        </>
      );
    }
    if (partner.state === 'connected') {
      return (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              {partner.partner?.name || 'Your partner'}
            </Text>
            <Text style={styles.infoText}>
              {`Connected since ${formatWhen(
                partner.partner?.connected_since || partner.connected_since,
              )}`}
            </Text>
          </View>
          {renderSharing()}
          <Button
            secondary
            title="Remove partner"
            disabled={busy}
            onPress={() =>
              confirm(
                'Remove your partner?',
                'They lose access to your pregnancy at once.',
                'Remove',
                removePartner,
              )
            }
          />
        </>
      );
    }
    if (partner.state === 'joined') {
      return (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              {`Linked with ${partner.linked_user?.name || 'your partner'}`}
            </Text>
            <Text style={styles.infoText}>
              {`Connected since ${formatWhen(partner.connected_since)}`}
            </Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Shared with you</Text>
            <SharedList titles={partner.shared} />
          </View>
          <Button
            secondary
            title="Leave"
            disabled={busy}
            onPress={() =>
              confirm(
                'Leave this pregnancy?',
                'Your access ends at once. You need a new code to join again.',
                'Leave',
                leavePartner,
              )
            }
          />
        </>
      );
    }
    return (
      <>
        {renderSharing()}
        <Button title="Invite partner" disabled={busy} onPress={invite} />
        {renderJoin()}
      </>
    );
  };

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Partner"
      subtitle="Share your pregnancy with one person you trust. You choose what they see.">
      {partner ? (
        renderState()
      ) : loadError ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            {loadError.message || "Couldn't load your partner details."}
          </Text>
          <Button secondary title="Try again" onPress={() => load()} />
        </View>
      ) : (
        <ActivityIndicator color={colors.pink} />
      )}
    </HealthTrackerLayout>
  );
};

const localStyles = StyleSheet.create({
  button: {marginTop: 8, marginBottom: 8},
  centered: {alignItems: 'center'},
  code: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 4,
    marginBottom: 10,
  },
  body: {fontSize: 13, lineHeight: 20},
  error: {fontSize: 13, lineHeight: 18, marginTop: 6},
  switchRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 8},
  switchCopy: {flex: 1, marginRight: 12},
});

export default PartnerScreen;
