from rest_framework import generics, permissions
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import Organization
from .serializers import RegisterSerializer, OrganizationSerializer


class RegisterView(generics.CreateAPIView):
    queryset = Organization.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = OrganizationSerializer

    def get_object(self):
        return self.request.user
