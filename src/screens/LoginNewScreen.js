import react from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
} from 'react-native';

const TrackingScreens = () => {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
      <ScrollView >
        <View style={{ backgroundColor: 'blue' }}>
        <Text style={{ fontSize: 30, fontWeight: 'bold', textAlign: 'left', margin: 40 }}>
          Create your Account
        </Text>
        </View>
        <View style={{ backgroundColor: "white", justifyContent: "flex-end",borderTopRightRadius:10,borderTopLeftRadius:10,overflow:"hidden",borderWidth:1,padding:10,marginTop:-20 }}>
          <View>
            <Text style={{ fontSize: 18, fontWeight: 'bold' }}> I am a </Text>
            <View style={{ flexDirection: 'row', padding: 10, justifyContent: 'space-evenly', margin: 10 }} >
              <TouchableOpacity style={{ backgroundColor: 'blue', padding: 10, borderRadius: 10, contentAlign: 'center' }}>
                <Text> Student</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: 'blue', padding: 10, borderRadius: 10, contentAlign: 'center' }}>
                <Text>  Employer</Text>
              </TouchableOpacity>
             </View>
          </View>
          <View>
            <Text style={{ fontSize: 18, fontWeight: 'bold', margin: 30 }}> Full Name </Text>
            <TextInput placeholder="Enter your full name"></TextInput>
            <Text style={{ fontSize: 18, fontWeight: 'bold', margin: 30 }}> Phone or Email </Text>
            <TextInput placeholder="Enter your phone or email"></TextInput>
            <Text style={{ fontSize: 18, fontWeight: 'bold', margin: 30 }}> Password</Text>
            <TextInput placeholder="Enter your password"></TextInput>
            <Text style={{ fontSize: 18, fontWeight: 'bold', margin: 30 }}> Confirm Password</Text>
            <TextInput placeholder="Confirm your password"></TextInput>
            <TouchableOpacity style={{ backgroundColor: 'blue', padding: 10, margin: 40, borderRadius: 10, marginTop: 40 }}>
              <Text style={{ color: 'white', textAlign: 'center' }}>SIGN UP</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default TrackingScreens;


