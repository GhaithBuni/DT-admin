"use client";

import { authStorage } from "@/app/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Users, UserCheck, UserX, Clock, RefreshCw } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

interface CheckInRecord {
  _id: string;
  employeeName: string;
  role: string;
  checkInTime: string;
  checkOutTime: string;
  isActive: boolean;
}

interface Stats {
  _id: string;
  activeCount: number;
  totalCheckIns: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL!;
const base = (p: string) => `${API_URL}${p.startsWith("/") ? "" : "/"}${p}`;

const api = {
  getActiveEmployees: () => {
    const token = authStorage.getToken();
    return fetch(base("/checkins/active"), {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  },
  getHistory: () => {
    const token = authStorage.getToken();
    return fetch(base("/checkins/history"), {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  },
  getStats: () => {
    const token = authStorage.getToken();
    return fetch(base("/checkins/stats"), {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  },
  checkOut: (id: string) => {
    const token = authStorage.getToken();
    return fetch(base(`/checkins/checkout/${id}`), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  },
};

const DashboardPage = () => {
  const isAuthenticated = authStorage.isAuthenticated();
  const router = useRouter();
  const [activeEmployees, setActiveEmployees] = useState<CheckInRecord[]>([]);
  const [history, setHistory] = useState<CheckInRecord[]>([]);
  const [stats, setStats] = useState<Stats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    fetchData();
    // Refresh data every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [activeRes, historyRes, statsRes] = await Promise.all([
        api.getActiveEmployees(),
        api.getHistory(),
        api.getStats(),
      ]);

      if (activeRes.ok) setActiveEmployees(await activeRes.json());
      if (historyRes.ok) setHistory(await historyRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch (error) {
      toast.error("Fel", {
        description: "Kunde inte hämta data. Försök igen senare.",
      });
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCheckOut = async (id: string, employeeName: string) => {
    try {
      const response = await api.checkOut(id);

      if (response.ok) {
        toast.success("Utcheckning lyckades", {
          description: `${employeeName} har checkats ut.`,
        });
        fetchData(); // Refresh data
      } else {
        throw new Error("Checkout failed");
      }
    } catch (error) {
      toast.error("Fel", {
        description: "Kunde inte checka ut. Försök igen.",
      });
      console.error("Error checking out:", error);
    }
  };

  const formatSwedishDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("sv-SE", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const calculateDuration = (checkIn: string, checkOut: string) => {
    const duration = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const getRoleVariant = (
    role: string
  ): "default" | "secondary" | "destructive" | "outline" => {
    const variants: {
      [key: string]: "default" | "secondary" | "destructive" | "outline";
    } = {
      ensam: "default",
      presentar: "secondary",
      runner: "outline",
      delar: "destructive",
    };
    return variants[role] || "default";
  };

  const getRoleColor = (role: string) => {
    const colors: { [key: string]: string } = {
      ensam: "bg-blue-500",
      presentar: "bg-green-500",
      runner: "bg-yellow-500",
      delar: "bg-purple-500",
    };
    return colors[role] || "bg-gray-500";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Laddar...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">
            Personalöversikt
          </h1>
          <p className="text-muted-foreground mt-2">
            Övervaka personalens in- och utcheckningar
          </p>
        </div>
        <Button
          onClick={fetchData}
          disabled={refreshing}
          variant="outline"
          size="icon"
          className="h-10 w-10"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktiva Nu</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeEmployees.length}</div>
            <p className="text-xs text-muted-foreground">
              {activeEmployees.length === 1 ? "person" : "personer"} incheckad
              {activeEmployees.length !== 1 && "e"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Totalt Poster</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{history.length}</div>
            <p className="text-xs text-muted-foreground">
              Alla in-/utcheckningar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Utcheckade</CardTitle>
            <UserX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {history.filter((r) => !r.isActive).length}
            </div>
            <p className="text-xs text-muted-foreground">Avslutade pass</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Roller</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.length}</div>
            <p className="text-xs text-muted-foreground">Olika arbetsroller</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">
            Aktiva ({activeEmployees.length})
          </TabsTrigger>
          <TabsTrigger value="history">Historik</TabsTrigger>
          <TabsTrigger value="stats">Statistik</TabsTrigger>
        </TabsList>

        {/* Active Employees Tab */}
        <TabsContent value="active" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Aktiv Personal</CardTitle>
              <CardDescription>
                Personal som är incheckad just nu
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activeEmployees.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  Ingen aktiv personal för tillfället
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Namn</TableHead>
                      <TableHead>Roll</TableHead>
                      <TableHead>Incheckningstid</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Åtgärder</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeEmployees.map((employee) => (
                      <TableRow key={employee._id}>
                        <TableCell className="font-medium">
                          {employee.employeeName}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRoleVariant(employee.role)}>
                            {employee.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatSwedishDateTime(employee.checkInTime)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="default" className="bg-green-500">
                            Aktiv
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            onClick={() =>
                              handleCheckOut(
                                employee._id,
                                employee.employeeName
                              )
                            }
                            variant="destructive"
                            size="sm"
                          >
                            Checka Ut
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historik</CardTitle>
              <CardDescription>
                Alla in- och utcheckningar (senaste 100)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Namn</TableHead>
                    <TableHead>Roll</TableHead>
                    <TableHead>Incheckning</TableHead>
                    <TableHead>Utcheckning</TableHead>
                    <TableHead>Varaktighet</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((record) => (
                    <TableRow key={record._id}>
                      <TableCell className="font-medium">
                        {record.employeeName}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRoleVariant(record.role)}>
                          {record.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatSwedishDateTime(record.checkInTime)}
                      </TableCell>
                      <TableCell>
                        {record.checkOutTime
                          ? formatSwedishDateTime(record.checkOutTime)
                          : "-"}
                      </TableCell>
                      <TableCell>
                        {record.checkOutTime
                          ? calculateDuration(
                              record.checkInTime,
                              record.checkOutTime
                            )
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={record.isActive ? "default" : "secondary"}
                          className={record.isActive ? "bg-green-500" : ""}
                        >
                          {record.isActive ? "Aktiv" : "Avslutad"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value="stats" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <Card key={stat._id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium capitalize">
                    {stat._id}
                  </CardTitle>
                  <div
                    className={`h-3 w-3 rounded-full ${getRoleColor(stat._id)}`}
                  />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Aktiva:
                      </span>
                      <span className="text-2xl font-bold text-green-600">
                        {stat.activeCount}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-sm text-muted-foreground">
                        Totala incheckningar:
                      </span>
                      <span className="text-2xl font-bold">
                        {stat.totalCheckIns}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {stats.length === 0 && (
            <Card>
              <CardContent className="py-10">
                <div className="text-center text-muted-foreground">
                  Ingen statistik tillgänglig ännu
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DashboardPage;
